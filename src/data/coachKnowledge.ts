/** Locally stored knowledge base for the rule-based coach. Matching is keyword-based – no AI model. */
export interface KnowledgeEntry {
  id: string;
  topic: string;
  keywords: string[];
  answer: string;
  suggestions?: string[];
  links?: { label: string; to: string }[];
}

export const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  { id: 'lose-weight', topic: 'Weight loss', keywords: ['lose weight', 'weight loss', 'fat loss', 'burn fat', 'lose fat', 'slim', 'belly fat', 'cut'],
    answer: 'Fat loss comes down to a sustained, moderate calorie deficit (about 300–500 kcal below maintenance). Combine 2–3 strength sessions a week (to keep muscle) with daily walking and 1–2 HIIT or cardio sessions. Prioritise protein (1.6 g per kg of body weight), sleep 7–9 hours and aim to lose roughly 0.5–1% of your body weight per week. Spot-reducing belly fat isn\'t possible; overall fat loss takes care of it.',
    suggestions: ['Suggest a fat burning workout', 'How much protein do I need?'], links: [{ label: 'Open Nutrition', to: '/nutrition' }] },
  { id: 'build-muscle', topic: 'Muscle building', keywords: ['build muscle', 'gain muscle', 'muscle gain', 'hypertrophy', 'bulk', 'get bigger', 'mass'],
    answer: 'To build muscle: train each muscle group about twice a week, do 10–20 hard sets per muscle per week in the 6–15 rep range, and add weight or reps over time (progressive overload). Eat a small calorie surplus (~200–300 kcal), get 1.6–2.2 g of protein per kg daily and sleep well. Expect around 0.25–0.5 kg of lean gain per month as a beginner.',
    suggestions: ['What is progressive overload?', 'Generate a muscle building plan'], links: [{ label: 'Smart Generator', to: '/workouts?tab=generator' }] },
  { id: 'protein', topic: 'Protein', keywords: ['protein', 'how much protein', 'protein intake', 'whey'],
    answer: 'A good target for active people is 1.2–2.0 g of protein per kg of body weight per day; 1.6 g/kg covers most goals. Spread it across 3–4 meals. Indian protein sources: paneer, curd/Greek yogurt, eggs, chicken, fish, dal, rajma, chole, sprouts, soya chunks and milk. Whey is a convenient supplement, not a necessity.',
    links: [{ label: 'Track protein', to: '/nutrition' }] },
  { id: 'rest-days', topic: 'Rest days', keywords: ['rest day', 'rest days', 'recovery', 'how often rest', 'overtraining', 'day off', 'sore', 'soreness', 'doms'],
    answer: 'Muscles grow and adapt during recovery, not during the workout. Most people do well with 1–2 full rest days a week and at least 48 hours before training the same muscle hard again. Muscle soreness (DOMS) peaks 24–72 hours after training; light movement, walking, hydration and sleep help. Take an extra rest day if you feel run down, sleep poorly or your performance drops.',
    suggestions: ['Should I rest today?'] },
  { id: 'progressive-overload', topic: 'Progressive overload', keywords: ['progressive overload', 'overload', 'plateau', 'stuck', 'not progressing', 'progress faster'],
    answer: 'Progressive overload means gradually making training harder so your body keeps adapting. Ways to do it: add 1–2 reps per set, add a small amount of weight (2.5–5%), add a set, slow down the lowering phase, or shorten rest. Change one variable at a time and log your workouts. FitTrack saves your reps and weights so you can beat your personal records.',
    links: [{ label: 'View personal records', to: '/progress' }] },
  { id: 'warm-up', topic: 'Warm-up', keywords: ['warm up', 'warmup', 'warm-up', 'before workout', 'stretch before'],
    answer: 'Warm up for 5–10 minutes: start with light cardio (brisk walk, jumping jacks) to raise your temperature, then do dynamic moves like leg swings, arm circles, inchworms and bodyweight squats. Finish with one or two light sets of your first exercise. Save long static stretches for after the workout.' },
  { id: 'cool-down', topic: 'Cool-down & stretching', keywords: ['cool down', 'cooldown', 'stretch', 'stretching', 'flexibility', 'mobility'],
    answer: 'After training, walk for 2–5 minutes to bring your heart rate down, then hold static stretches for 20–30 seconds each for the muscles you worked. Regular mobility work (a few minutes a day) improves range of motion and makes exercises like squats feel better.' },
  { id: 'beginner', topic: 'Getting started', keywords: ['beginner', 'start', 'new to', 'getting started', 'first time', 'never worked out', 'where do i begin', 'novice'],
    answer: 'Welcome! Start with 2–3 full-body sessions a week of 20–30 minutes. Focus on learning good form with bodyweight moves: squats, push-ups (incline is fine), glute bridges, rows and planks. Add a daily walk. After 3–4 weeks of consistency, add sets, reps or light weights. The best plan is the one you can stick to.',
    suggestions: ['Recommend a beginner routine'], links: [{ label: 'First Steps Full Body', to: '/workouts/first-steps' }] },
  { id: 'cardio-vs-weights', topic: 'Cardio vs weights', keywords: ['cardio or weights', 'cardio vs', 'weights vs cardio', 'should i do cardio', 'which is better'],
    answer: 'Both matter. Strength training builds and preserves muscle, bones and metabolism; cardio improves heart health and endurance. A balanced week for most people: 2–4 strength sessions plus 150 minutes of moderate cardio (or 75 minutes of vigorous cardio). Daily steps count too.' },
  { id: 'hiit', topic: 'HIIT', keywords: ['hiit', 'interval', 'intervals', 'tabata', 'high intensity'],
    answer: 'HIIT alternates short bursts of near-maximum effort with recovery, for example 30 seconds hard and 30 seconds easy. It is time-efficient and great for fitness, but it is demanding: 1–3 sessions a week is plenty, and you should have a basic fitness base first. Always warm up thoroughly.',
    links: [{ label: 'HIIT Inferno', to: '/workouts/hiit-inferno' }] },
  { id: 'water', topic: 'Hydration', keywords: ['water', 'hydration', 'hydrate', 'drink', 'dehydrated', 'how much water'],
    answer: 'A practical target is about 30–35 ml of water per kg of body weight per day, more in hot weather or when you sweat a lot. Pale yellow urine is a good sign you are hydrated. Drink a glass when you wake up, with each meal and around workouts.',
    links: [{ label: 'Log water', to: '/nutrition' }] },
  { id: 'sleep', topic: 'Sleep', keywords: ['sleep', 'tired', 'fatigue', 'insomnia', 'rest well'],
    answer: 'Aim for 7–9 hours a night. Poor sleep raises hunger hormones, lowers performance and slows recovery. Keep a regular bedtime, keep your room dark and cool, limit caffeine after 2 pm and avoid intense workouts right before bed if they keep you awake.' },
  { id: 'steps', topic: 'Steps', keywords: ['steps', 'walking', 'walk', '10000 steps', '10k steps', 'step count'],
    answer: 'Walking is underrated! 7,000–10,000 steps a day is linked with better health. If you are well below that, add 1,000–2,000 steps per day each week. Short walks after meals also help with blood sugar control.',
    links: [{ label: 'Log steps', to: '/dashboard' }] },
  { id: 'pre-workout-meal', topic: 'What to eat', keywords: ['eat before', 'pre workout', 'pre-workout', 'eat after', 'post workout', 'post-workout', 'meal timing'],
    answer: 'Before training (1–2 hours): a carb + protein meal like oats with milk, a banana with peanut butter, or poha with curd. After training: protein plus carbs within a few hours, e.g. dal-rice, paneer roti, eggs with toast or a whey shake with a banana. Total daily intake matters more than exact timing.' },
  { id: 'indian-diet', topic: 'Indian diet', keywords: ['indian diet', 'vegetarian', 'veg diet', 'roti', 'rice', 'dal', 'paneer', 'indian food'],
    answer: 'An Indian diet works well for fitness. Build each plate with: a protein (dal, paneer, curd, eggs, chicken, chole, rajma), a portion of carbs (1–3 rotis or a cup of rice), plenty of vegetables (sabzi, salad) and a little healthy fat. Vegetarians can hit protein goals by combining dal + curd + paneer + milk, or adding soya and whey.',
    links: [{ label: 'Food diary', to: '/nutrition' }] },
  { id: 'motivation', topic: 'Motivation', keywords: ['motivation', 'motivate', 'motivated', 'lazy', 'give up', 'quit', 'unmotivated', 'inspire', 'no energy'],
    answer: 'Motivation comes and goes; habits stay. Make the next workout tiny and specific: "10 minutes after work". Put your shoes by the door, track your streak and remember that a short workout beats no workout.',
    suggestions: ['Motivate me', 'Suggest a quick workout'] },
  { id: 'abs', topic: 'Abs', keywords: ['abs', 'six pack', 'sixpack', 'core', 'stomach', 'tummy'],
    answer: 'Visible abs come from low body fat (nutrition) plus a strong core. Train your core 2–3 times a week with planks, dead bugs, bicycle crunches and leg raises. Heavy compound lifts like squats and deadlifts also work your core hard.',
    links: [{ label: 'Core Crusher', to: '/workouts/core-crusher' }] },
  { id: 'injury', topic: 'Pain & injury', keywords: ['pain', 'injury', 'injured', 'hurt', 'hurts', 'sharp pain', 'knee pain', 'back pain', 'shoulder pain'],
    answer: 'Stop any exercise that causes sharp, stabbing or joint pain; that is different from normal muscle burn. Rest the area, and if pain persists for more than a few days, is severe, or came with swelling or numbness, see a doctor or physiotherapist. I\'m a rule-based assistant and can\'t diagnose injuries.' },
  { id: 'how-often', topic: 'Training frequency', keywords: ['how often', 'how many days', 'times a week', 'days a week', 'frequency', 'every day'],
    answer: 'For most goals, 3–5 training days a week works well. Beginners: 2–3 full-body days. Intermediate: 4 days (upper/lower). Advanced: 5–6 days (push/pull/legs). Training every day is fine only if intensity and muscle groups vary and you include easy days.',
    links: [{ label: 'Build a weekly plan', to: '/workouts?tab=generator' }] },
  { id: 'reps-sets', topic: 'Sets & reps', keywords: ['how many reps', 'how many sets', 'rep range', 'sets and reps', 'reps'],
    answer: 'General guide: Strength 3–6 reps × 4–5 sets (2–3 min rest). Muscle building 8–12 reps × 3–4 sets (60–90 s rest). Endurance / fat loss 12–20 reps × 2–3 sets (30–45 s rest). Finish each set with 1–3 reps "in the tank".' },
  { id: 'bmi', topic: 'BMI', keywords: ['bmi', 'body mass index', 'healthy weight', 'ideal weight'],
    answer: 'BMI = weight (kg) ÷ height (m)². WHO adult ranges: under 18.5 underweight, 18.5–24.9 healthy, 25–29.9 overweight, 30+ obese. It is a quick screening tool but doesn\'t account for muscle mass; waist measurement and how you feel and perform matter too.',
    links: [{ label: 'BMI calculator', to: '/progress' }] },
  { id: 'supplements', topic: 'Supplements', keywords: ['supplement', 'supplements', 'creatine', 'pre workout supplement', 'bcaa', 'fat burner'],
    answer: 'Supplements are optional. The best-researched are creatine monohydrate (3–5 g/day), whey protein (for convenience) and vitamin D if you are deficient. "Fat burners" have little evidence behind them. Check with a doctor before taking supplements, especially if you have a medical condition.' },
  { id: 'about', topic: 'About me', keywords: ['who are you', 'what are you', 'are you ai', 'are you a bot', 'are you real', 'chatgpt', 'help', 'what can you do'],
    answer: 'I\'m FitTrack Coach, a rule-based fitness assistant. I match keywords in your message against a built-in knowledge base and your own FitTrack data. I am not an AI model and not a doctor. I can suggest workouts, explain exercise technique, help with rest days and nutrition basics, and give you a push when you need one.',
    suggestions: ['Suggest a workout', 'How do I do a push-up?', 'Should I rest today?', 'Motivate me'] },
];

export const MOTIVATION = [
  'The only bad workout is the one that didn\'t happen. Even 10 minutes counts.',
  'You don\'t have to be extreme, just consistent.',
  'Discipline is choosing what you want most over what you want now.',
  'Strong is built one rep at a time. Go get today\'s reps.',
  'Your future self is watching. Make them proud.',
  'Progress, not perfection. Show up, do the work, repeat.',
  'Sweat now, shine later. Your streak is waiting.',
  'Every expert was once a beginner who refused to quit.',
  'Tired? Do the warm-up. Most days, momentum takes care of the rest.',
  'Small daily wins add up to big results. Win today.',
];

export const FALLBACK_SUGGESTIONS = ['Suggest a workout', 'How do I squat?', 'Should I rest today?', 'How much protein do I need?', 'Motivate me'];
