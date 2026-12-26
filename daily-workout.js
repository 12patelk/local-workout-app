(() => {
  'use strict';

  const DAY = 86400000;
  const MAIN_MINUTES = 30;
  const SETUP_SECONDS = 75;
  const GYM_WARMUP = 420;
  const HOME_WARMUP = 300;
  const BLOCK_WEEKS = 3;
  const phases = [
    { name: 'Strength', main: ['4–6', 150, 3], accessory: ['8–12', 75, 2], note: 'Leave 2–3 reps in reserve. Give primary lifts the full rest.' },
    { name: 'Muscle building', main: ['8–12', 90, 3], accessory: ['10–15', 60, 3], note: 'Use a controlled lowering phase and leave about 2 reps in reserve.' },
    { name: 'Tempo and balance', main: ['6–10', 105, 3], accessory: ['8–12', 75, 2], note: 'Lower for about 3 seconds. On one-sided lifts, match the less strong side.' },
    { name: 'Work capacity', main: ['12–15', 75, 3], accessory: ['12–18', 45, 2], note: 'Use a lighter load and a steady pace. Keep several reps in reserve.' },
    { name: 'Strength practice', main: ['3–5', 180, 3], accessory: ['6–10', 90, 2], note: 'Keep the low-rep work submaximal. Leave at least 2 clean reps in reserve.' },
    { name: 'Deload', main: ['6–8', 90, 2], accessory: ['8–10', 60, 2], note: 'Reduce load and sets this week. Leave at least 4 reps in reserve.' }
  ];

  const home = {
    'Upper A': [
      [['Band Push-Up', 'bands'], ['Push-Up', 'bodyweight']],
      [['Band Bent-Over Row', 'bands'], ['Barbell Row from Floor', 'barbell', 'Barbell Bent-Over Row'], ['Prone W Raise', 'bodyweight']],
      [['Band Pull-Apart', 'bands'], ['Prone Reverse Fly', 'bodyweight']],
      [['Band Curl', 'bands'], ['Barbell Curl from Floor', 'barbell'], ['Dead Bug', 'bodyweight', null, true]]
    ],
    'Lower A': [
      [['Band Front Squat', 'bands'], ['Tempo Bodyweight Squat', 'bodyweight']],
      [['Romanian Deadlift from Floor', 'barbell', 'Romanian Deadlift (Barbell)'], ['Band Good Morning', 'bands'], ['Single-Leg Glute Bridge', 'bodyweight', null, true]],
      [['Reverse Lunge', 'bodyweight', null, true], ['Band Split Squat', 'bands', null, true]],
      [['Single-Leg Calf Raise', 'bodyweight', null, true], ['Band Calf Raise', 'bands']]
    ],
    'Upper B': [
      [['Standing Band Press', 'bands'], ['Pike Push-Up', 'bodyweight']],
      [['Barbell Row from Floor', 'barbell', 'Barbell Bent-Over Row'], ['Single-Arm Band Row under Foot', 'bands', null, true], ['Prone Y Raise', 'bodyweight']],
      [['Band Chest Press (Band Around Back)', 'bands'], ['Close-Grip Push-Up', 'bodyweight']],
      [['Band Triceps Extension', 'bands'], ['Bird Dog', 'bodyweight', null, true]]
    ],
    'Lower B': [
      [['Barbell Deadlift from Floor', 'barbell', 'Barbell Deadlift'], ['Band Deadlift', 'bands'], ['Bodyweight Single-Leg Hinge', 'bodyweight', null, true]],
      [['Band Split Squat', 'bands', null, true], ['Paused Split Squat', 'bodyweight', null, true]],
      [['Glute Bridge', 'bodyweight'], ['Band Lateral Walk', 'bands', null, true]],
      [['Reverse Crunch', 'bodyweight'], ['Dead Bug', 'bodyweight', null, true]]
    ]
  };

  const unilateral = {
    'Upper A': ['Single-Arm Machine Row', 'Single-Arm Dumbbell Press'],
    'Upper B': ['Single-Arm Dumbbell Shoulder Press', 'Single-Arm Cable Row'],
    'Lower A': ['Dumbbell Split Squat', 'Single-Leg DB RDL'],
    'Lower B': ['Dumbbell Reverse Lunge', 'Single-Leg Press']
  };
  const extras = {
    'Upper A': ['Cable Bicep Curl', 'Cable Lateral Raise', 'Cable Face Pull', 'Heavy Cable Crunch'],
    'Upper B': ['Cable Tricep Pushdown', 'Machine Rear Delt Fly (Reverse Pec Deck)', 'Dumbbell Hammer Curl', 'Heavy Cable Crunch'],
    'Lower A': ['Seated Calf Raise (Machine)', 'Leg Extension Machine', 'Heavy Cable Crunch', 'Hip Abductor Machine'],
    'Lower B': ['Standing Calf Raise (Machine)', 'Seated Leg Curl Machine', 'Hanging Leg Raise', 'Hip Adductor Machine']
  };
  const homeExtras = [
    ['Reverse Crunch', 'bodyweight'], ['Dead Bug', 'bodyweight', null, true],
    ['Single-Leg Calf Raise', 'bodyweight', null, true], ['Bird Dog', 'bodyweight', null, true],
    ['Band Pull-Apart', 'bands'], ['Band Curl', 'bands'], ['Barbell Curl from Floor', 'barbell']
  ];
  const stretches = {
    upper: ['Wall slides · 8 slow reps', 'Open-book rotations · 5 each side', 'Scapular push-ups · 8 reps', 'Gentle arm circles · 20 seconds each way'],
    lower: ['Knee-to-wall ankle rocks · 8 each side', '90/90 hip switches · 6 each way', 'Bodyweight hip hinges · 8 reps', 'Reverse lunge with reach · 5 each side']
  };
  const recovery = [
    ['Hips and ankles', '90/90 hip switches and knee-to-wall rocks'],
    ['Shoulders and upper back', 'wall slides and open-book rotations'],
    ['Full-body reset', 'cat-cow and reverse lunges with a comfortable reach']
  ];

  function dayNumber(date) {
    return Date.parse(date + 'T00:00:00Z') / DAY;
  }

  function localDate(now = new Date()) {
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(part => String(part).padStart(2, '0')).join('-');
  }

  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
  }

  function recoveryContext(records, day) {
    const prior = Object.entries(records).map(([date, record]) => ({ ...record, age: day - dayNumber(date) }));
    const recentSleep = prior.filter(record => record.age >= 0 && record.age <= 1 && record.sleep > 0)
      .sort((a, b) => a.age - b.age)[0];
    const sleepBaseline = prior.filter(record => record.age >= 2 && record.age <= 29 && record.sleep > 0)
      .map(record => record.sleep);
    const minutes = prior.find(record => record.age === 1)?.activity || 0;
    const activityBaseline = prior.filter(record => record.age >= 2 && record.age <= 29 && record.activity > 0)
      .map(record => record.activity);
    const signals = [];
    if (sleepBaseline.length >= 7 && recentSleep && recentSleep.sleep <= median(sleepBaseline) - 90) {
      signals.push('Sleep was at least 90 minutes below your recent median.');
    }
    if (activityBaseline.length >= 7 && minutes >= Math.max(60, 2 * median(activityBaseline))) {
      signals.push('Yesterday’s tracked exercise was well above your typical active day.');
    }
    const context = recentSleep || minutes
      ? [recentSleep && 'Recent sleep available', minutes && 'Yesterday’s exercise available'].filter(Boolean).join(' · ')
      : 'No recent sleep or exercise in your Google Health snapshot.';
    return { signals, context };
  }

  function homeLift([name, gear, historyName, perSide], main = false) {
    return { name, gear, historyName, perSide, isComp: main };
  }

  function homeAvailable(gear, equipment) {
    return gear === 'bodyweight' || equipment === 'both' || equipment === gear;
  }

  function liftSeconds(lift) {
    return SETUP_SECONDS + lift.sets * lift.workSeconds + (lift.sets - 1) * lift.rest;
  }

  function prescribe(lift, phase, role, lighter) {
    const [target, rest, sets] = phase[role];
    const reps = lift.gear && lift.gear !== 'barbell' && Number(target.split('–')[0]) < 8 ? '8–12' : target;
    return {
      ...lift, reps, rest, sets: lighter ? Math.min(sets, 2) : sets,
      workSeconds: 12 + Number(reps.split('–')[1]) * 4 * (lift.perSide ? 2 : 1),
      noNumericLoad: lift.gear === 'bands' || lift.gear === 'bodyweight'
    };
  }

  function plan({ date, environment, equipment, lighter, force, choice, routines, templates, logs, health }) {
    const day = dayNumber(date);
    const splits = [...new Set(routines.map(routine => routine.split))];
    const completed = logs.filter(row => row.workout_date <= date && splits.includes(row.split_name) &&
      Object.values(row.session_data || {}).some(sets => Array.isArray(sets) &&
        sets.some(set => set.set !== 'Warmup' && Number(set.reps) > 0)));
    const completedDaily = completed.filter(row => row.option_name?.startsWith('Daily · '));
    const firstDaily = completedDaily.at(-1)?.workout_date;
    const finishedDays = new Set(completed.filter(row => firstDaily && row.workout_date >= firstDaily &&
      row.workout_date < date).map(row => row.workout_date));
    const week = Math.floor(finishedDays.size / 4);
    const cycleLength = (phases.length - 1) * BLOCK_WEEKS + 1;
    const phase = phases[Math.floor((week % cycleLength) / BLOCK_WEEKS)];
    const weekday = new Date(day * DAY).getUTCDay();
    const scheduled = { 1: 0, 2: 1, 4: 2, 6: 3 }[weekday];
    const slept = recoveryContext(health, day);
    const latest = completed[0];
    const savedToday = latest?.workout_date === date;
    const nextSplit = splits[latest ? (splits.indexOf(latest.split_name) + 1) % splits.length : scheduled ?? 0];
    const split = choice?.split ?? nextSplit;
    const focus = split.split(' (')[0];
    const easy = lighter || slept.signals.length > 0 || phase === phases[5];
    const prep = stretches[focus.startsWith('Upper') ? 'upper' : 'lower'];
    const conditioning = weekday === 3 && phase === phases[3] && !easy;
    const base = {
      phase: phase.name, week: week % cycleLength + 1, cycleLength, split, prep, health: slept,
      lighter: easy, latest, nextSplit, blockSession: finishedDays.size % (phase === phases[5] ? 4 : 12) + 1
    };
    if (savedToday && !choice && !force) {
      return { ...base, title: 'Workout saved', lifts: [], extras: [], minutes: 0,
        description: `Next strength workout: ${nextSplit.split(' (')[0]}.`, completedToday: true };
    }
    if (scheduled === undefined && !force && !choice) {
      const [title, details] = recovery[day % recovery.length];
      return conditioning
        ? { ...base, title: 'Low-impact intervals', lifts: [], extras: [], minutes: 30,
            description: '5 min easy warm-up, 20 rounds of 30 sec of work / 30 sec easy, then 5 min cooldown. Rotate brisk marching, low-impact step jacks, and lateral step-touches. Keep the effort moderate.' }
        : { ...base, title, lifts: [], extras: [], minutes: 30,
            description: `10 min of comfortable mobility, then up to 20 min of easy walking. Start with ${details}.` };
    }

    const optionNames = routines.filter(routine => routine.split === split).map(routine => routine.option);
    const fresh = logs.filter(row => row.split_name === split && row.workout_date < date).slice(0, 3);
    const choiceOffset = (week + (scheduled ?? weekday)) % optionNames.length;
    const orderedOptions = [...optionNames.slice(choiceOffset), ...optionNames.slice(0, choiceOffset)];
    const option = choice?.option ?? orderedOptions.find(name => !fresh.some(row => row.option_name === name || row.option_name === 'Daily · ' + name)) ?? orderedOptions[0];
    const atHome = environment === 'Home';
    const lightPhase = easy ? phases[5] : phase;
    const warmup = atHome ? HOME_WARMUP : GYM_WARMUP;
    const candidates = atHome
      ? home[focus].map((group, i) => {
          const available = group.filter(([, gear]) => homeAvailable(gear, equipment));
          const loaded = available.filter(([, gear]) => gear !== 'bodyweight');
          const pool = loaded.length && phase !== phases[2] ? loaded : available;
          return homeLift(pool[(week + i) % pool.length], i < 2);
        })
      : templates[split].Gym[option].lifts.map((lift, i) => {
          const substitute = phase === phases[2] && i < 2 ? unilateral[focus][i] : null;
          return substitute ? { ...lift, name: substitute, perSide: true } : lift;
        });

    const lifts = [];
    let seconds = warmup;
    for (const [i, candidate] of candidates.entries()) {
      const role = i === 0 || i === 1 && phase === phases[2] ? 'main' : 'accessory';
      const lift = prescribe(candidate, lightPhase, role, easy);
      if (i === 0 || seconds + liftSeconds(lift) <= MAIN_MINUTES * 60) {
        lifts.push(lift);
        seconds += liftSeconds(lift);
      }
    }
    const extraCandidates = atHome
      ? homeExtras.filter(([, gear]) => homeAvailable(gear, equipment)).map(item => homeLift(item))
      : extras[focus].map(name => ({ name, isComp: false }));
    return {
      ...base, option, lifts, warmup, minutes: Math.ceil(seconds / 60),
      extras: easy ? [] : [...candidates, ...extraCandidates]
        .filter((candidate, i, all) => all.findIndex(other => other.name === candidate.name) === i && !lifts.some(lift => lift.name === candidate.name))
        .map(candidate => ({ ...prescribe(candidate, phase, 'accessory', false), sets: 2, extra: true })),
      title: focus,
      description: easy ? phases[5].note : phase.note
    };
  }

  globalThis.DailyWorkout = { plan, localDate, liftSeconds, mainMinutes: MAIN_MINUTES };
})();
