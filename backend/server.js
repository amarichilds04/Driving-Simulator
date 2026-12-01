require('dotenv').config(); // configure .env for JWT first
const express = require('express'); // establish express
const path = require('path'); // path to connect to frontend
const pool = require('./db');
const bcrypt = require('bcrypt'); // password hashing 
const jwt = require('jsonwebtoken'); // JWT token for authentication and session
const helmet = require('helmet'); // security
const rateLimit = require('express-rate-limit');
const authLimiter = rateLimit ({ windowMs: 15 * 60 * 1000, max: 10 }); // this prevents bot account creation from being spammed 


const app = express();// express app instance

//var for port number
const PORT = process.env.PORT || 4000;

//establishes helmet for security and connection to web server
app.set('trust proxy', 1);
app.use(helmet ({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10kb' }));

//middleware to serve static files
app.use(express.static(path.join(__dirname,'..','frontend')))


app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api/signup', authLimiter);
app.use('/api/login', authLimiter);
//check for JWT when application starts
function validateEnv(){
    const required = ['JWT_SECRET']
    const missing = required.filter(key => !process.env[key]);

    if (missing.length > 0) {
        console.error(`Missing environment variables. ${missing.join(', ')} `);
        process.exit(1)
    }

}
validateEnv();

// function to verify user authorization
function authenticate(req, res, next) {
    const header = req.headers.authorization;
    const token = header && header.startsWith('Bearer ')
        ? header.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({ error: 'Please sign in.' });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        return res.status(401).json({ error: 'Session expired. Sign in again.' });
    }
}


// Create an account
app.post('/api/signup', async (req, res) => {
   // throw try and catch to assign message to error
    try {
        // requires these fields for signup
        const { name, email, password } = req.body;

        //verify that users enter string in these parameters
        if (
            typeof name !== 'string' || !name.trim() ||
            typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' ||
            password.length < 8 || password.length > 72
        ) {
            return res.status(400).json({
                error: 'Enter your name, email, and a password of 8–72 characters.'
            });
        }

        // use bcrypt to hash password
        const passwordHash = await bcrypt.hash(password, 12);

        //query to insert in database
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email`,
            [name.trim(), email.trim().toLowerCase(), passwordHash]
        );

        const user = result.rows[0];
        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '2h', algorithm: 'HS256' }
        );

        res.status(201).json({ user, token });
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                error: 'An account with this email already exists.'
            });
        }
        console.error(err);
        res.status(500).json({ error: 'Could not create account.' });
    }
});

// Sign in
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash
             FROM users WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        const user = result.rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        res.json({
            user: { id: user.id, name: user.name, email: user.email },
            token
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Could not sign in.' });
    }
});

app.get('/api/me', authenticate, async (req, res) =>{

    try{

        const result = await pool.query(
            `SELECT id, name, 
            email FROM users WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0){
            return res.status(401).json({ error: 'Account not found.'});
        }

        res.json(result.rows[0]);

    }catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Could not find account.' });
    }


});

// ---- Driving game scores ----
const BONUS_CAP = 50;      // must match MaxBonus in the Unity game
const PASS_MARK = 80;
const clampInt = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));

// Save a finished drive. The user comes from the login token, never from the game's data.
app.post('/api/scores', authenticate, async (req, res) => {
    try {
        const p = req.body;
        const mode = p && typeof p.mode === 'string' ? p.mode.toLowerCase() : '';
        if (!p || p.game !== 'RoadReady' || p.version !== 1 ||
            !['tutorial', 'reallife'].includes(mode) ||
            !Array.isArray(p.infractions) || !Array.isArray(p.bonuses) ||
            p.infractions.length > 2000 || p.bonuses.length > 2000) {
            return res.status(400).json({ error: 'Invalid score data.' });
        }

        // Recompute the score instead of trusting the number the game sent
        const penalty = p.infractions.reduce((s, i) => s + clampInt(i && i.points, 0, 100), 0);
        const bonus = Math.min(BONUS_CAP,
            p.bonuses.reduce((s, b) => s + clampInt(b && b.points, 0, 10), 0));
        const score = Math.max(0, 100 - penalty + bonus);

        const result = await pool.query(
            `INSERT INTO driving_scores
               (user_id, mode, score, bonus_points, penalty_points, failed, seconds, details)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id, score, created_at`,
            [req.user.id, mode, score, bonus, penalty,
            mode === 'tutorial' && score < PASS_MARK,
            clampInt(p.seconds, 0, 86400),
            JSON.stringify({
                infractions: p.infractions,
                bonuses: p.bonuses,
                problemAreas: Array.isArray(p.problemAreas) ? p.problemAreas : [],
                objectivesCompleted: clampInt(p.objectivesCompleted, 0, 1000),
                objectivesTotal: clampInt(p.objectivesTotal, 0, 1000)
            })]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Could not save score.' });
    }
});

// The logged-in user's past drives (newest first)
app.get('/api/scores', authenticate, async (req, res) => {
    try {
        const r = await pool.query(
            `SELECT id, mode, score, bonus_points, penalty_points, failed, seconds, created_at
             FROM driving_scores WHERE user_id = $1
             ORDER BY created_at DESC LIMIT 50`,
            [req.user.id]
        );
        res.json(r.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Could not load scores.' });
    }
});

app.get('/api/questions', async (req, res) =>{
   
   try{
    const question = await pool.query(
        'SELECT id, question, explanation, answer FROM questions'
    )
    const options = await pool.query(
        'SELECT question_id, value, text, sort_order FROM question_options ORDER BY question_id, sort_order' 
    )
    for (const q of question.rows){
        q.options = [];
        for ( const row of options.rows) {
            if (row.question_id === q.id){
                q.options.push({ value: row.value, text: row.text})
            }
        }
    }
    res.json(question.rows);

    }catch (err) {
        console.log('error:', err);
        res.status(500).json({ error: 'Questions were not able to be loaded.' });
    }
});

app.post('/api/answer', authenticate, async (req, res) => {
    const {question_id, selected } = req.body;

   
    try {
        // get user id
        const user = req.user.id;
        
        // look for answer
        const search_answer = await pool.query (
            'SELECT answer FROM questions WHERE id =$1',
            [question_id]
        );
            
        //if answer cant be found for whatever reason
        if (search_answer.rows.length === 0 ){
            return res.status(404).json({error: 'Question not found. '})
        }

        // the server searches as opposed to local browser
        const correct_answer = search_answer.rows[0].answer === selected;
       
        // this tracks the answers users place into database
        await pool.query(
            `INSERT INTO user_answers (user_id, question_id, correct)
             VALUES ($1, $2, $3)`,
            [user, question_id, correct_answer]

        );

        if(correct_answer) {
            await pool.query(
            'DELETE FROM missed_questions WHERE user_id = $1 and question_id = $2',
            [user, question_id]
            );
        } else {
            await pool.query (
                `INSERT INTO missed_questions (user_id, question_id, selected_answer)
                 VALUES ($1, $2, $3) 
                 ON CONFLICT (user_id, question_id)
                 DO UPDATE SET selected_answer = EXCLUDED.selected_answer
                `,
                [user, question_id, selected]
            )
        }

        res.json({correct_answer});
    } catch (err){
        console.error(err);
        res.status(500).json({ error: 'Could not save answer.'});
    }
});

app.get('/api/progress', authenticate, async(req, res) => {
    try{
        const missed_problems = await pool.query(
            `SELECT question_id AS id, selected_answer as "selectedAnswer"
            FROM missed_questions WHERE user_id = $1`,
            [req.user.id]
        );
        const user_total = await pool.query(
            `SELECT COUNT(*) AS answered,
            COUNT(*) FILTER (WHERE correct) AS right
            FROM user_answers WHERE user_id = $1`,
            [req.user.id]
        );

        res.json({
            missed: missed_problems.rows,
            totals: {
                answered: Number(user_total.rows[0].answered),
            right: Number(user_total.rows[0].right)
        }
    });
    } catch(err){
        console.log(err)
        res.status(500).json({ error: 'Problem or total could not be retrieved.'})
    }
    
});


// test to verify database is connected
app.get('/api/db-test', async (req, res) => {
    try {
        const testresult = await pool.query(
            'SELECT current_database() AS database'
        );

        res.json({
            message: 'Database connection success!',
            database: testresult.rows[0].database
        });
    } catch (err) {
        console.error('Database error:', err.message);
        res.status(500).json({
            error: 'couldnt connect to db.'
        });
    }
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Server error '});
});

app.listen(PORT, ()=>{
    console.log(`Server running on port ${PORT}`);
});