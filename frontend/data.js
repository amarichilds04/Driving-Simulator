// Shared study data used by the quiz, mock exam, sign quiz and dashboard.

// Chapter of the Missouri Driver Guide that covers each quiz question
const QUESTION_CHAPTERS = {
    'railroad-crossing-no-gates': 7,
    'passing-on-shoulder': 7,
    'missed-interstate-exit': 6,
    'instruction-permit-age': 1,
    'instruction-permit-fee': 1,
    'license-renewal-reminder': 1,
    'motorcycle-permit-age': 1,
    'intermediate-license-restrictions': 1,
    'organ-donor': 1,
    'driver-examination-location': 1,
    'vehicle-driving-test-inspection': 2,
    'fail-driving-test-three-times': 2,
    'double-solid-yellow-lines': 7,
    'missouri-interstate-speed-limits': 7,
    'flashing-red-light': 7,
    'yellow-signal-light': 7,
    'speed-restriction-sign': 7,
    'approaching-railroad-crossing': 7,
    'work-zone-signs': 7,
    'no-right-on-red': 7,
    'emergency-vehicles': 3,
    'school-bus-children': 3,
    'turn-signal-distance': 8,
    'handicapped-parking': 5,
    'downhill-parking': 5,
    'green-traffic-signal': 7,
    'littering': 4,
    'tractor-trailer-stopping-distance': 4,
    'truck-no-zone': 4,
    'seat-belts-child-restraints': 8,
    'tailgated': 8,
    'liability-insurance': 13,
    'proof-of-insurance': 13,
    'unpaid-crash-damages': 13,
    'reporting-crashes': 13,
    'satop': 10,
    'ignition-interlock-cost': 10,
    'adult-bac-limit': 10,
    'point-advisory-letter': 11,
    'driver-record-points': 11,
    'fact-abbreviation': 11,
    'front-window-tint': 14,
    'license-plate-frame': 14,
    'vehicle-title-deadline': 12
};

// English chapter titles (translations live in the i18n files)
const CHAPTER_TITLES = {
    1: 'The Missouri Driver License',
    2: 'The Driver Examination',
    3: 'Rules of the Road',
    4: 'Sharing the Road',
    5: 'Parking',
    6: 'Highway Driving',
    7: 'Pavement Markings, Traffic Signs, and Signals',
    8: 'Safe Driving Tips for Everyday Driving',
    9: 'Safe Driving Tips for Special Driving Conditions',
    10: 'Alcohol, Drugs, and Driving',
    11: 'The Point System',
    12: 'Vehicle Titling and Registration',
    13: 'Mandatory Insurance',
    14: 'Safety and Emissions Inspections & Required Equipment',
    15: 'Commercial Vehicles',
    16: 'Distracted Driving and Electronic Communication Devices'
};

const TOTAL_CHAPTERS = 16;

// Missouri written test rules
const EXAM_LENGTH = 25;
const EXAM_PASS_MARK = 20;

// Road signs for the sign quiz. "meaning" is the English answer text.
const ROAD_SIGNS = [
    { id: 'stop', image: 'images/stop.svg', meaning: 'Come to a complete stop, then go only when it is safe.' },
    { id: 'yield', image: 'images/yield.svg', meaning: 'Slow down and give the right-of-way to traffic and pedestrians.' },
    { id: 'do-not-enter', image: 'images/do-not-enter.svg', meaning: 'Do not enter. You would be going the wrong way.' },
    { id: 'no-right-on-red', image: 'images/no-right-on-red.svg', meaning: 'You may not turn right while the light is red.' },
    { id: 'railroad', image: 'images/railroad.svg', meaning: 'Railroad crossing ahead. Slow down, look, and listen for trains.' },
    { id: 'pedestrian', image: 'images/pedestrian.svg', meaning: 'Watch for people crossing the road.' },
    { id: 'speed-limit', image: 'images/speed-limit.svg', meaning: 'The maximum legal speed on this road.' },
    { id: 'flagger', image: 'images/work-zone.svg', meaning: 'Flagger ahead in a work zone. Be ready to stop.' },
    { id: 'flashing-red', image: 'images/flashing-red.svg', meaning: 'Stop completely, the same as a stop sign.' },
    { id: 'yellow-signal', image: 'images/yellow-signal.svg', meaning: 'The light is about to turn red. Stop if you can do so safely.' },
    { id: 'double-yellow', image: 'images/double-yellow.svg', meaning: 'No passing for traffic in either direction.' },
    { id: 'road-work-ahead', image: 'images/signs/road-work-ahead.png', meaning: 'Road work ahead. Slow down and watch for workers.' },
    { id: 'merge', image: 'images/signs/merge.png', meaning: 'Your lane ends. Merge left when it is safe.' },
    { id: 'right-lane-closed', image: 'images/signs/right-lane-closed.png', meaning: 'The right lane is closed ahead. Move to the left lane.' },
    { id: 'slow-vehicles', image: 'images/signs/slow-vehicles.png', meaning: 'Slow-moving vehicles ahead.' },
    { id: 'handicapped-parking', image: 'images/signs/handicapped-parking.png', meaning: 'Parking only for vehicles with a disability placard or plates.' },
    { id: 'green-arrow', image: 'images/signs/green-arrow.png', meaning: 'You may turn in the direction of the arrow. Oncoming traffic must stop.' },
    { id: 'flashing-yellow-arrow', image: 'images/signs/flashing-yellow-arrow.png', meaning: 'You may turn left, but you must first yield to oncoming traffic and pedestrians.' }
];

const SIGN_QUIZ_LENGTH = 10;
