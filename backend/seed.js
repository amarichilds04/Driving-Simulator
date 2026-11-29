
const fs = require('fs');
const path = require('path');
const pool = require('./db')


async function gatherQuestions(){
    const questions = JSON.parse(fs.readFileSync(path.join(__dirname, 'question.json'),'utf8'));
    const client = await pool.connect();


    try {
        await client.query('BEGIN');

        for (const q of questions) {
            await client.query(
                `INSERT INTO questions (id, question, answer, explanation)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (id) DO UPDATE SET
                    question = EXCLUDED.question,
                    answer = EXCLUDED.answer,
                    explanation = EXCLUDED.explanation`,
                [q.id, q.question, q.answer, q.explanation]
            );

            for (const [index, option] of q.options.entries()) {
                await client.query(
                    `INSERT INTO question_options
                     (question_id, value, text, sort_order)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (question_id, value)
                     DO UPDATE SET text = EXCLUDED.text, sort_order = EXCLUDED.sort_order`,
                    [q.id, option.value, option.text, index]
                );
            }
        }

        await client.query('COMMIT');
        console.log(`Imported ${questions.length} quiz questions.`);
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
        await pool.end();
    }
}

gatherQuestions().catch(err => {
    console.error('Question import failed:', err);
    process.exitCode = 1;
});
