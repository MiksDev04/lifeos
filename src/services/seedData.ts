import { AppData, UserProfile, WorkoutPlans, WorkoutSession, Weekday } from '../types';
import { STORAGE_VERSION, WEEKDAYS } from '../lib/constants';
import { addDays, getMondayOfWeek, getWeekdayName, toDateStr } from '../utils/dateUtils';

export function buildDefaultWorkoutPlans(): WorkoutPlans {
  return {
    Monday: {
      focus: 'Upper Body Push',
      exercises: [
        { id: 'ex_mon_1', name: 'Barbell Bench Press', sets: 4, reps: '8–10', weight: '65 kg', duration: '', notes: 'Controlled 2s descent' },
        { id: 'ex_mon_2', name: 'Overhead Dumbbell Press', sets: 3, reps: '10', weight: '18 kg', duration: '', notes: 'Full lockout, core braced' },
        { id: 'ex_mon_3', name: 'Incline Dumbbell Flyes', sets: 3, reps: '12', weight: '12 kg', duration: '', notes: 'Pause on stretch' },
        { id: 'ex_mon_4', name: 'Tricep Rope Pushdown', sets: 3, reps: '12–15', weight: '20 kg', duration: '', notes: '' },
      ],
    },
    Tuesday: {
      focus: 'Lower Body Strength',
      exercises: [
        { id: 'ex_tue_1', name: 'Barbell Back Squat', sets: 4, reps: '6–8', weight: '80 kg', duration: '', notes: 'Hit parallel cleanly' },
        { id: 'ex_tue_2', name: 'Romanian Deadlift', sets: 3, reps: '10', weight: '60 kg', duration: '', notes: 'Neutral spine' },
        { id: 'ex_tue_3', name: 'Walking Lunges', sets: 3, reps: '12 / leg', weight: '12 kg', duration: '', notes: '' },
        { id: 'ex_tue_4', name: 'Standing Calf Raises', sets: 4, reps: '15', weight: '40 kg', duration: '', notes: '' },
      ],
    },
    Wednesday: {
      focus: 'Active Recovery & Core',
      exercises: [
        { id: 'ex_wed_1', name: 'Zone 2 Brisk Walk / Jog', sets: 1, reps: '1', weight: 'Bodyweight', duration: '35 min', notes: 'Easy nasal breathing pace' },
        { id: 'ex_wed_2', name: 'Plank Hold', sets: 3, reps: '1', weight: 'Bodyweight', duration: '60 sec', notes: '' },
        { id: 'ex_wed_3', name: 'Hip & Thoracic Mobility Flow', sets: 1, reps: '1', weight: 'Bodyweight', duration: '15 min', notes: '' },
      ],
    },
    Thursday: {
      focus: 'Upper Body Pull',
      exercises: [
        { id: 'ex_thu_1', name: 'Weighted Pull-Ups / Lat Pulldown', sets: 4, reps: '8–10', weight: '55 kg', duration: '', notes: 'Full scapular squeeze' },
        { id: 'ex_thu_2', name: 'Seated Cable Row', sets: 3, reps: '10–12', weight: '50 kg', duration: '', notes: '' },
        { id: 'ex_thu_3', name: 'Face Pulls', sets: 3, reps: '15', weight: '15 kg', duration: '', notes: 'External rotation focus' },
        { id: 'ex_thu_4', name: 'Alternating Bicep Curls', sets: 3, reps: '12', weight: '12 kg', duration: '', notes: '' },
      ],
    },
    Friday: {
      focus: 'Full Body Conditioning',
      exercises: [
        { id: 'ex_fri_1', name: 'Trap Bar / Conventional Deadlift', sets: 3, reps: '5', weight: '95 kg', duration: '', notes: 'Explosive concentric' },
        { id: 'ex_fri_2', name: 'Kettlebell Swings', sets: 4, reps: '15', weight: '20 kg', duration: '', notes: '60s rest between sets' },
        { id: 'ex_fri_3', name: 'Push-Ups', sets: 3, reps: '15', weight: 'Bodyweight', duration: '', notes: '' },
        { id: 'ex_fri_4', name: 'Rowing Machine Intervals', sets: 5, reps: '250m', weight: '', duration: '10 min', notes: '1:1 work-rest ratio' },
      ],
    },
    Saturday: {
      focus: 'Endurance Run / Cardio',
      exercises: [
        { id: 'ex_sat_1', name: 'Easy 5K Outdoor Run', sets: 1, reps: '1', weight: 'Bodyweight', duration: '30 min', notes: 'Keep cadence steady' },
        { id: 'ex_sat_2', name: 'Hamstring & Quad Stretch', sets: 1, reps: '1', weight: 'Bodyweight', duration: '10 min', notes: '' },
      ],
    },
    Sunday: {
      focus: 'Scheduled Rest & Reset',
      exercises: [],
    },
  };
}

function makeCompletedSession(
  plans: WorkoutPlans,
  dateStr: string,
  status: 'completed' | 'rest' | 'skipped',
  notes = ''
): WorkoutSession {
  const dayName: Weekday = getWeekdayName(dateStr, WEEKDAYS);
  const plan = plans[dayName];
  const plannedSnapshot = plan.exercises.map((e) => ({ ...e }));
  const actualExercises = plan.exercises.map((e) => ({
    ...e,
    completed: status === 'completed',
  }));
  return {
    date: dateStr,
    dayName,
    focus: plan.focus,
    status,
    plannedSnapshot,
    actualExercises,
    completedAt: status === 'completed' ? `${dateStr}T18:30:00.000Z` : null,
    notes,
    editAudit: [],
  };
}

export function buildEmptyData(currentUser: UserProfile | null = null, users: UserProfile[] = []): AppData {
  return {
    version: STORAGE_VERSION,
    auth: {
      isAuthenticated: Boolean(currentUser),
      currentUser,
      users,
    },
    settings: {
      theme: 'light',
      defaultPageSize: 8,
    },
    workoutPlans: buildDefaultWorkoutPlans(),
    workoutSessions: {},
    tasks: [],
    taskEvents: [],
    otakuCategories: [
      { id: 'cat_favorites', name: 'Favorites' },
      { id: 'cat_watchlist', name: 'Watchlist' },
    ],
    otakuItems: [],
    goals: [],
    goalProgressHistory: [],
  };
}

export function buildSeededData(): AppData {
  const today = toDateStr();
  const thisMonday = getMondayOfWeek(today);
  const lastMonday = addDays(thisMonday, -7);
  const twoWeeksAgoMonday = addDays(thisMonday, -14);
  const demoUser: UserProfile = {
    id: 'usr_demo',
    name: 'Alex Rivera',
    email: 'alex.rivera@lifeos.local',
    createdAt: '2025-11-10T09:00:00.000Z',
    updatedAt: '2026-12-20T14:20:00.000Z',
  };

  const plans = buildDefaultWorkoutPlans();
  const workoutSessions: Record<string, WorkoutSession> = {};

  // Last week (all recorded)
  workoutSessions[addDays(lastMonday, 0)] = makeCompletedSession(plans, addDays(lastMonday, 0), 'completed', 'Solid bench press progression.');
  workoutSessions[addDays(lastMonday, 1)] = makeCompletedSession(plans, addDays(lastMonday, 1), 'completed', 'Legs felt strong.');
  workoutSessions[addDays(lastMonday, 2)] = makeCompletedSession(plans, addDays(lastMonday, 2), 'rest', 'Recovery walk only.');
  workoutSessions[addDays(lastMonday, 3)] = makeCompletedSession(plans, addDays(lastMonday, 3), 'completed', 'Focused on slow pull-ups.');
  workoutSessions[addDays(lastMonday, 4)] = makeCompletedSession(plans, addDays(lastMonday, 4), 'skipped', 'Late project deployment.');
  workoutSessions[addDays(lastMonday, 5)] = makeCompletedSession(plans, addDays(lastMonday, 5), 'completed', 'Great morning 5K.');
  workoutSessions[addDays(lastMonday, 6)] = makeCompletedSession(plans, addDays(lastMonday, 6), 'rest', 'Full recovery day.');

  // Two weeks ago
  workoutSessions[addDays(twoWeeksAgoMonday, 0)] = makeCompletedSession(plans, addDays(twoWeeksAgoMonday, 0), 'completed');
  workoutSessions[addDays(twoWeeksAgoMonday, 1)] = makeCompletedSession(plans, addDays(twoWeeksAgoMonday, 1), 'completed');
  workoutSessions[addDays(twoWeeksAgoMonday, 2)] = makeCompletedSession(plans, addDays(twoWeeksAgoMonday, 2), 'completed');
  workoutSessions[addDays(twoWeeksAgoMonday, 3)] = makeCompletedSession(plans, addDays(twoWeeksAgoMonday, 3), 'skipped', 'Mild shoulder soreness.');
  workoutSessions[addDays(twoWeeksAgoMonday, 4)] = makeCompletedSession(plans, addDays(twoWeeksAgoMonday, 4), 'completed');
  workoutSessions[addDays(twoWeeksAgoMonday, 6)] = makeCompletedSession(plans, addDays(twoWeeksAgoMonday, 6), 'rest');

  // Earlier 2026 & 2025 snapshots for yearly/monthly dashboard filters
  const historicalDates: Array<{ date: string; status: 'completed' | 'rest' | 'skipped'; note?: string }> = [
    { date: '2026-11-02', status: 'completed' },
    { date: '2026-11-04', status: 'completed' },
    { date: '2026-11-06', status: 'completed' },
    { date: '2026-11-08', status: 'rest' },
    { date: '2026-10-05', status: 'completed' },
    { date: '2026-10-07', status: 'skipped', note: 'Travel day' },
    { date: '2026-10-09', status: 'completed' },
    { date: '2026-09-14', status: 'completed' },
    { date: '2026-09-16', status: 'completed' },
    { date: '2026-08-10', status: 'completed' },
    { date: '2026-07-06', status: 'completed' },
    { date: '2026-06-08', status: 'completed' },
    { date: '2026-05-04', status: 'completed' },
    { date: '2026-04-06', status: 'completed' },
    { date: '2026-03-09', status: 'completed' },
    { date: '2026-02-09', status: 'completed' },
    { date: '2026-01-12', status: 'completed' },
    { date: '2025-12-08', status: 'completed', note: 'Winter baseline block' },
    { date: '2025-12-10', status: 'completed' },
    { date: '2025-12-12', status: 'skipped' },
    { date: '2025-11-17', status: 'completed' },
  ];
  for (const h of historicalDates) {
    workoutSessions[h.date] = makeCompletedSession(plans, h.date, h.status, h.note || '');
  }

  // Note: Current week intentionally leaves today unrecorded if it's Monday so unrecorded days behave cleanly!
  if (thisMonday < today) {
    workoutSessions[thisMonday] = makeCompletedSession(plans, thisMonday, 'completed', 'Started the week strong.');
  }

  return {
    version: STORAGE_VERSION,
    auth: {
      isAuthenticated: false,
      currentUser: demoUser,
      users: [demoUser],
    },
    settings: {
      theme: 'light',
      defaultPageSize: 6,
    },
    workoutPlans: plans,
    workoutSessions,
    tasks: [
      {
        id: 'tsk_1',
        title: 'Finalize Q4 sprint retrospective notes',
        description: 'Summarize action items, blockers, and carryover stories for engineering sync.',
        dueDate: addDays(today, 2),
        priority: 'High',
        category: 'Work',
        status: 'In Progress',
        pinned: true,
        archived: false,
        createdAt: addDays(today, -4) + 'T09:00:00.000Z',
        updatedAt: addDays(today, -1) + 'T14:30:00.000Z',
        completedAt: null,
      },
      {
        id: 'tsk_2',
        title: 'Renew gym membership & check locker key',
        description: 'Compare 6-month vs annual renewal discount at front desk.',
        dueDate: addDays(today, 4),
        priority: 'Medium',
        category: 'Health',
        status: 'Pending',
        pinned: true,
        archived: false,
        createdAt: addDays(today, -6) + 'T10:15:00.000Z',
        updatedAt: addDays(today, -6) + 'T10:15:00.000Z',
        completedAt: null,
      },
      {
        id: 'tsk_3',
        title: 'Reconcile monthly budget spreadsheet',
        description: 'Verify utility bills, groceries, and recurring subscriptions.',
        dueDate: addDays(today, 5),
        priority: 'High',
        category: 'Finance',
        status: 'Pending',
        pinned: false,
        archived: false,
        createdAt: addDays(today, -3) + 'T08:45:00.000Z',
        updatedAt: addDays(today, -2) + 'T16:10:00.000Z',
        completedAt: null,
      },
      {
        id: 'tsk_4',
        title: 'Read Chapter 6 of Designing Data-Intensive Applications',
        description: 'Take structured notes on partitioning strategies and rebalancing.',
        dueDate: addDays(today, 7),
        priority: 'Medium',
        category: 'Learning',
        status: 'Pending',
        pinned: false,
        archived: false,
        createdAt: addDays(today, -5) + 'T19:00:00.000Z',
        updatedAt: addDays(today, -5) + 'T19:00:00.000Z',
        completedAt: null,
      },
      {
        id: 'tsk_5',
        title: 'Schedule dental checkup',
        description: 'Prefer a weekday morning appointment.',
        dueDate: addDays(today, 10),
        priority: 'Low',
        category: 'Personal',
        status: 'Pending',
        pinned: false,
        archived: false,
        createdAt: addDays(today, -2) + 'T11:30:00.000Z',
        updatedAt: addDays(today, -2) + 'T11:30:00.000Z',
        completedAt: null,
      },
      {
        id: 'tsk_6',
        title: 'Replace water filter cartridge',
        description: 'Spare filter is inside the lower pantry cabinet.',
        dueDate: addDays(today, -2),
        priority: 'Low',
        category: 'Errands',
        status: 'Completed',
        pinned: false,
        archived: false,
        createdAt: addDays(today, -10) + 'T10:00:00.000Z',
        updatedAt: addDays(today, -2) + 'T17:20:00.000Z',
        completedAt: addDays(today, -2) + 'T17:20:00.000Z',
      },
      {
        id: 'tsk_7',
        title: 'Submit annual laptop hardware audit form',
        description: 'Confirmed serial number and charger inventory.',
        dueDate: '2026-11-18',
        priority: 'Medium',
        category: 'Work',
        status: 'Completed',
        pinned: false,
        archived: false,
        createdAt: '2026-11-10T08:00:00.000Z',
        updatedAt: '2026-11-17T15:00:00.000Z',
        completedAt: '2026-11-17T15:00:00.000Z',
      },
      {
        id: 'tsk_8',
        title: 'Back up tax receipts to encrypted drive',
        description: 'Archived 2025 PDFs and receipts.',
        dueDate: '2025-12-20',
        priority: 'High',
        category: 'Finance',
        status: 'Completed',
        pinned: false,
        archived: true,
        createdAt: '2025-12-10T10:00:00.000Z',
        updatedAt: '2025-12-19T13:10:00.000Z',
        completedAt: '2025-12-18T19:00:00.000Z',
      },
      {
        id: 'tsk_9',
        title: 'Refactor auth mock validation helpers',
        description: 'Isolated Zod schema helpers into src/lib/schemas.ts.',
        dueDate: '2026-10-12',
        priority: 'High',
        category: 'Work',
        status: 'Completed',
        pinned: false,
        archived: false,
        createdAt: '2026-10-05T09:00:00.000Z',
        updatedAt: '2026-10-11T16:45:00.000Z',
        completedAt: '2026-10-11T16:45:00.000Z',
      },
    ],
    taskEvents: [
      { id: 'tev_1', taskId: 'tsk_1', taskTitle: 'Finalize Q4 sprint retrospective notes', type: 'created', note: 'Task created.', timestamp: addDays(today, -4) + 'T09:00:00.000Z' },
      { id: 'tev_2', taskId: 'tsk_1', taskTitle: 'Finalize Q4 sprint retrospective notes', type: 'pinned', note: 'Task pinned for priority.', timestamp: addDays(today, -3) + 'T08:00:00.000Z' },
      { id: 'tev_3', taskId: 'tsk_1', taskTitle: 'Finalize Q4 sprint retrospective notes', type: 'status_changed', note: 'Moved from Pending to In Progress.', timestamp: addDays(today, -1) + 'T14:30:00.000Z' },
      { id: 'tev_4', taskId: 'tsk_6', taskTitle: 'Replace water filter cartridge', type: 'created', note: 'Task created.', timestamp: addDays(today, -10) + 'T10:00:00.000Z' },
      { id: 'tev_5', taskId: 'tsk_6', taskTitle: 'Replace water filter cartridge', type: 'completed', note: 'Marked as Completed.', timestamp: addDays(today, -2) + 'T17:20:00.000Z' },
      { id: 'tev_6', taskId: 'tsk_7', taskTitle: 'Submit annual laptop hardware audit form', type: 'completed', note: 'Marked as Completed.', timestamp: '2026-11-17T15:00:00.000Z' },
      { id: 'tev_7', taskId: 'tsk_8', taskTitle: 'Back up tax receipts to encrypted drive', type: 'completed', note: 'Marked as Completed.', timestamp: '2025-12-18T19:00:00.000Z' },
      { id: 'tev_8', taskId: 'tsk_8', taskTitle: 'Back up tax receipts to encrypted drive', type: 'archived', note: 'Task archived.', timestamp: '2025-12-19T13:10:00.000Z' },
      { id: 'tev_9', taskId: 'tsk_9', taskTitle: 'Refactor auth mock validation helpers', type: 'completed', note: 'Marked as Completed.', timestamp: '2026-10-11T16:45:00.000Z' },
    ],
    otakuCategories: [
      { id: 'cat_all_time', name: 'All-Time Favorites' },
      { id: 'cat_seasonal', name: 'Currently Following' },
      { id: 'cat_weekend', name: 'Weekend Reads' },
      { id: 'cat_backlog', name: 'Backlog' },
    ],
    otakuItems: [
      {
        id: 'otk_1',
        title: 'Frieren: Beyond Journey’s End',
        categoryId: 'cat_all_time',
        type: 'Anime',
        status: 'Completed',
        rating: 10,
        notes: 'Remarkable pacing, soundtrack, and quiet emotional depth. Worth rewatching before Season 2.',
        coverUrl: '',
        paletteIdx: 0,
        updatedAt: '2026-11-28T20:00:00.000Z',
      },
      {
        id: 'otk_2',
        title: 'Vagabond',
        categoryId: 'cat_all_time',
        type: 'Manga',
        status: 'On Hold',
        rating: 10,
        notes: 'Paused around the Farming Arc; artwork remains unmatched.',
        coverUrl: '',
        paletteIdx: 1,
        updatedAt: '2026-10-14T18:10:00.000Z',
      },
      {
        id: 'otk_3',
        title: 'Omniscient Reader’s Viewpoint',
        categoryId: 'cat_weekend',
        type: 'Manhwa',
        status: 'Currently Watching/Reading',
        rating: 9,
        notes: 'Caught up through chapter 235; compelling meta-narrative.',
        coverUrl: '',
        paletteIdx: 5,
        updatedAt: '2026-12-21T22:00:00.000Z',
      },
      {
        id: 'otk_4',
        title: 'The Apothecary Diaries',
        categoryId: 'cat_seasonal',
        type: 'Light Novel',
        status: 'Currently Watching/Reading',
        rating: 9,
        notes: 'Reading Volume 5 after finishing the anime.',
        coverUrl: '',
        paletteIdx: 2,
        updatedAt: '2026-12-18T19:40:00.000Z',
      },
      {
        id: 'otk_5',
        title: 'Pluto',
        categoryId: 'cat_all_time',
        type: 'Anime',
        status: 'Completed',
        rating: 9,
        notes: 'Tight 8-episode mystery thriller with standout cinematography.',
        coverUrl: '',
        paletteIdx: 3,
        updatedAt: '2026-09-22T21:15:00.000Z',
      },
      {
        id: 'otk_6',
        title: 'Lord of the Mysteries',
        categoryId: 'cat_backlog',
        type: 'Web Novel',
        status: 'Plan to Watch/Read',
        rating: null,
        notes: 'Recommended for intricate worldbuilding and power systems.',
        coverUrl: '',
        paletteIdx: 4,
        updatedAt: '2026-12-02T11:30:00.000Z',
      },
      {
        id: 'otk_7',
        title: 'Dungeon Meshi',
        categoryId: 'cat_weekend',
        type: 'Manga',
        status: 'Completed',
        rating: 9,
        notes: 'Rare fantasy series that ties every subplot together cleanly.',
        coverUrl: '',
        paletteIdx: 2,
        updatedAt: '2026-08-19T14:20:00.000Z',
      },
      {
        id: 'otk_8',
        title: 'Look Back',
        categoryId: 'cat_all_time',
        type: 'Movie',
        status: 'Completed',
        rating: 9,
        notes: 'Concise, expressive tribute to creative dedication.',
        coverUrl: '',
        paletteIdx: 0,
        updatedAt: '2026-07-05T17:00:00.000Z',
      },
    ],
    goals: [
      {
        id: 'gol_1',
        title: 'Run a sub-25 minute 5K',
        description: 'Build aerobic base with consistent Saturday runs and mid-week tempo work.',
        category: 'Fitness',
        targetDate: addDays(today, 45),
        progress: 67,
        status: 'active',
        milestones: [
          { id: 'ms_1', title: 'Complete 5K continuously under 30 min', completed: true, completedAt: '2026-09-12T07:30:00.000Z' },
          { id: 'ms_2', title: 'Hold 5:15 / km pace for 3 km', completed: true, completedAt: '2026-11-08T08:00:00.000Z' },
          { id: 'ms_3', title: 'Log official sub-25:00 5K time trial', completed: false, completedAt: null },
        ],
        createdAt: '2026-08-01T08:00:00.000Z',
        updatedAt: '2026-11-08T08:00:00.000Z',
        completedAt: null,
      },
      {
        id: 'gol_2',
        title: 'Complete TypeScript Architecture Course',
        description: 'Work through advanced generics, schema validation, and modular React patterns.',
        category: 'Learning',
        targetDate: addDays(today, 18),
        progress: 50,
        status: 'active',
        milestones: [
          { id: 'ms_4', title: 'Finish strict typing & generics modules', completed: true, completedAt: '2026-10-15T19:00:00.000Z' },
          { id: 'ms_5', title: 'Migrate personal organizer project to TS + Zod', completed: true, completedAt: '2026-12-10T20:15:00.000Z' },
          { id: 'ms_6', title: 'Write unit tests for service layer', completed: false, completedAt: null },
          { id: 'ms_7', title: 'Build capstone performance audit doc', completed: false, completedAt: null },
        ],
        createdAt: '2026-09-15T10:00:00.000Z',
        updatedAt: '2026-12-10T20:15:00.000Z',
        completedAt: null,
      },
      {
        id: 'gol_3',
        title: 'Publish portfolio case study update',
        description: 'Refresh screenshots, metrics, and responsive demo notes.',
        category: 'Career',
        targetDate: addDays(today, -6),
        progress: 40,
        status: 'active',
        milestones: [
          { id: 'ms_8', title: 'Capture desktop & mobile screenshots', completed: true, completedAt: '2026-11-28T13:00:00.000Z' },
          { id: 'ms_9', title: 'Draft write-up and publish live', completed: false, completedAt: null },
        ],
        createdAt: '2026-11-01T09:00:00.000Z',
        updatedAt: '2026-11-28T13:00:00.000Z',
        completedAt: null,
      },
      {
        id: 'gol_4',
        title: 'Build 6-month emergency fund',
        description: 'Automate monthly transfers into high-yield savings account.',
        category: 'Finance',
        targetDate: '2026-11-30',
        progress: 100,
        status: 'completed',
        milestones: [
          { id: 'ms_10', title: 'Reach 3 months runway', completed: true, completedAt: '2026-05-15T12:00:00.000Z' },
          { id: 'ms_11', title: 'Reach full 6 months runway', completed: true, completedAt: '2026-11-22T12:00:00.000Z' },
        ],
        createdAt: '2025-12-01T09:00:00.000Z',
        updatedAt: '2026-11-22T12:00:00.000Z',
        completedAt: '2026-11-22T12:00:00.000Z',
      },
    ],
    goalProgressHistory: [
      { id: 'gph_1', goalId: 'gol_1', goalTitleSnapshot: 'Run a sub-25 minute 5K', previousProgress: 0, newProgress: 0, note: 'Goal created.', eventType: 'created', timestamp: '2026-08-01T08:00:00.000Z' },
      { id: 'gph_2', goalId: 'gol_1', goalTitleSnapshot: 'Run a sub-25 minute 5K', previousProgress: 0, newProgress: 33, note: 'Completed milestone: Complete 5K continuously under 30 min', eventType: 'milestone', timestamp: '2026-09-12T07:30:00.000Z' },
      { id: 'gph_3', goalId: 'gol_1', goalTitleSnapshot: 'Run a sub-25 minute 5K', previousProgress: 33, newProgress: 67, note: 'Completed milestone: Hold 5:15 / km pace for 3 km', eventType: 'milestone', timestamp: '2026-11-08T08:00:00.000Z' },
      { id: 'gph_4', goalId: 'gol_2', goalTitleSnapshot: 'Complete TypeScript Architecture Course', previousProgress: 0, newProgress: 0, note: 'Goal created.', eventType: 'created', timestamp: '2026-09-15T10:00:00.000Z' },
      { id: 'gph_5', goalId: 'gol_2', goalTitleSnapshot: 'Complete TypeScript Architecture Course', previousProgress: 0, newProgress: 25, note: 'Completed milestone: Finish strict typing & generics modules', eventType: 'milestone', timestamp: '2026-10-15T19:00:00.000Z' },
      { id: 'gph_6', goalId: 'gol_2', goalTitleSnapshot: 'Complete TypeScript Architecture Course', previousProgress: 25, newProgress: 50, note: 'Completed milestone: Migrate personal organizer project to TS + Zod', eventType: 'milestone', timestamp: '2026-12-10T20:15:00.000Z' },
      { id: 'gph_7', goalId: 'gol_3', goalTitleSnapshot: 'Publish portfolio case study update', previousProgress: 0, newProgress: 40, note: 'Uploaded finalized screenshots and outline.', eventType: 'progress', timestamp: '2026-11-28T13:00:00.000Z' },
      { id: 'gph_8', goalId: 'gol_4', goalTitleSnapshot: 'Build 6-month emergency fund', previousProgress: 0, newProgress: 50, note: 'Reached 3 months runway.', eventType: 'progress', timestamp: '2026-05-15T12:00:00.000Z' },
      { id: 'gph_9', goalId: 'gol_4', goalTitleSnapshot: 'Build 6-month emergency fund', previousProgress: 50, newProgress: 100, note: 'Transferred final savings installment.', eventType: 'completed', timestamp: '2026-11-22T12:00:00.000Z' },
    ],
  };
}
