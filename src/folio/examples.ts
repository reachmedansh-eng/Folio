import { appPath } from '../lib/appPath'
import type { TemplateId } from '../templates/meta'
import type { Achievement, Experience, ExtraItem, ExtraSection, ExtraType, Extracurricular, Interest, Leadership, Media, Project, Skill } from './model'
import { DEFAULT_SITE, type FolioDoc } from './site'

/**
 * Example Folios: one fictional student for each of the five templates.
 *
 * Every person, school, organisation and piece of work here is invented for demonstration.
 * Pictures are Folio's own abstract sample studies (public/templates/samples), standing in
 * for a student's photographs. The examples are ordinary Folio documents and are drawn by the
 * same renderer as a student's own website.
 */

export interface ExampleFolio {
  id: string
  templateId: TemplateId
  name: string
  focus: string
  level: string
  summary: string
  highlights: string[]
  doc: FolioDoc
}

const pic = (name: string, aspect: number, alt: string): Media => ({ src: appPath(`/templates/samples/${name}.svg`), alt, aspect })

/** Builders keep the content readable and give every entry a stable id. */
function build(key: string) {
  let n = 0
  const id = (kind: string) => `${key}-${kind}-${++n}`
  return {
    project: (title: string, description: string, media: Media | null, date: string, category: string, technologies: string[], supporting = ''): Project => ({ id: id('p'), title, description, media, date, link: '', technologies, category, supporting }),
    achievement: (title: string, organisation: string, date: string, description: string): Achievement => ({ id: id('a'), title, description, date, organisation, link: '', media: null }),
    skill: (name: string, area: string, context: string): Skill => ({ id: id('s'), name, context, area }),
    leadership: (role: string, organisation: string, timeframe: string, description: string, contribution = ''): Leadership => ({ id: id('l'), role, organisation, timeframe, description, contribution }),
    experience: (role: string, organisation: string, timeframe: string, description: string, contribution = ''): Experience => ({ id: id('e'), role, organisation, timeframe, description, contribution }),
    interest: (name: string, description: string, media: Media | null): Interest => ({ id: id('i'), name, description, media }),
    activity: (activity: string, role: string, timeframe: string, description: string, contribution = ''): Extracurricular => ({ id: id('x'), activity, role, timeframe, description, contribution }),
    item: (title: string, patch: Partial<ExtraItem> = {}): ExtraItem => ({ id: id('n'), title, text: '', meta: '', date: '', link: '', media: null, ...patch }),
    section: (type: ExtraType, title: string, items: ExtraItem[], text = '', layout = 'auto'): ExtraSection => ({ id: id('sec'), type, title, layout, text, hidden: false, items }),
  }
}

/* ------------------------------ Maison: a young writer ------------------------------ */
const m = build('maison')
const elena: ExampleFolio = {
  id: 'elena-marlowe',
  templateId: 'maison',
  name: 'Elena Marlowe',
  focus: 'Writing and journalism',
  level: 'Year 11',
  summary: 'A writer’s Folio told as a photo essay: reported features, a school magazine and the reading behind them.',
  highlights: ['Projects', 'Publications', 'Leadership'],
  doc: {
    about: {
      name: 'Elena Marlowe',
      headline: 'Writer and student journalist',
      intro: 'I write about the places people overlook: bus depots, allotments, the back rooms of libraries. I edit my school magazine, and I am learning how to report a story properly before I try to tell it beautifully.',
      school: 'Ashcombe School',
      level: 'Year 11',
      location: 'Bristol, United Kingdom',
    },
    content: {
      projects: [
        m.project('The Last Night Bus', 'A long-form feature following the final route of the night out of the city. I rode it four times, interviewed two drivers and eleven passengers, and wrote 3,000 words about who is still awake at three in the morning.', pic('bands', 3 / 2, 'An empty road under a banded evening sky'), '2025', 'Feature writing', ['Interviewing', 'Long-form editing'], 'Published in the spring issue of the school magazine.'),
        m.project('Allotment Year', 'Twelve short essays, one a month, about a shared allotment and the people who keep it. Each essay is paired with one photograph taken the same week.', pic('leaves', 4 / 5, 'Close view of overlapping green leaves'), '2024', 'Essay series', ['Essay writing', 'Photography']),
        m.project('Understudy', 'A one-act play about the night an understudy finally goes on. Written for the school drama festival and staged with a cast of five.', pic('stage', 3 / 2, 'A lit stage with empty chairs'), '2024', 'Playwriting', ['Dialogue', 'Stage direction'], 'Performed twice at the summer festival.'),
        m.project('A Map of Small Rooms', 'A hand-bound zine of flash fiction, each story set in a single room. Forty copies, typeset and stitched by hand.', pic('tiles', 1, 'A grid of patterned tiles'), '2023', 'Fiction', ['Typesetting', 'Bookbinding']),
      ],
      achievements: [
        m.achievement('Regional Young Writers’ Prize, first place', 'West Country Writers’ Trust', '2025', 'Awarded for “The Last Night Bus” in the under-16 non-fiction category.'),
        m.achievement('Shortlisted, National Schools Essay Competition', 'Schools Essay Society', '2024', 'One of twelve essays shortlisted from across the country.'),
        m.achievement('Drama Festival, Best New Script', 'Ashcombe School', '2024', 'Given by a panel of visiting playwrights for “Understudy”.'),
      ],
      skills: [
        m.skill('Interviewing', 'Reporting', 'Preparing questions, listening well, and checking quotes back with the person.'),
        m.skill('Long-form editing', 'Writing', 'Cutting a 5,000-word draft to 3,000 without losing its argument.'),
        m.skill('Fact-checking', 'Reporting', 'Every name, date and number in the magazine is checked twice.'),
        m.skill('Typesetting', 'Production', 'Laying out the magazine and my own zines for print.'),
        m.skill('Public reading', 'Writing', 'Reading my own work aloud at open-mic nights and assemblies.'),
      ],
      leadership: [
        m.leadership('Editor', 'The Ashcombe Review', '2024 – 2025', 'I run the school magazine: three issues a year, a team of fourteen writers and illustrators.', 'Introduced an edit meeting where every writer gets feedback before print.'),
        m.leadership('Founder', 'Lunchtime Writing Room', '2023 – 2025', 'A weekly drop-in for anyone who wants forty quiet minutes to write.', 'It now has around twenty regulars across four year groups.'),
      ],
      experiences: [
        m.experience('Work experience, newsroom', 'The Avon Courier', '2025', 'A week on the local desk, shadowing a reporter and writing two short news pieces.', 'One of my pieces ran in the weekend edition.'),
        m.experience('Volunteer', 'Hartwell Community Library', '2023 – 2024', 'Saturday mornings running the children’s story hour and shelving returns.'),
      ],
      interests: [
        m.interest('Film photography', 'I carry a small 35mm camera and shoot one roll a month. It has made me notice more before I write.', pic('ripples', 4 / 5, 'Ripples on still water')),
        m.interest('Old maps', 'I collect out-of-date street maps and look for the roads that are no longer there.', pic('arches', 3 / 2, 'A model of receding arches')),
        m.interest('Radio documentaries', 'Listening to how a story is built from voices alone.', null),
      ],
      extracurriculars: [
        m.activity('Debate Society', 'Speaker', '2023 – 2025', 'Fortnightly debates and two regional tournaments.'),
        m.activity('Choir', 'Alto', '2022 – 2025', 'Two concerts a year and the winter carol service.'),
      ],
    },
    extras: [
      m.section('publications', 'Publications', [
        m.item('The Last Night Bus', { meta: 'The Ashcombe Review', date: '2025', text: 'Feature, 3,000 words.' }),
        m.item('What the Allotment Knows', { meta: 'Young Voices Anthology', date: '2024', text: 'Essay selected for a regional anthology.' }),
        m.item('Notes from the Newsroom', { meta: 'The Avon Courier, schools page', date: '2025', text: 'A short piece on my week of work experience.' }),
      ]),
      m.section('testimonials', 'In other words', [m.item('Ms Okoro', { text: 'Elena asks the question everyone else was too polite to ask, and then writes it down exactly as it was answered.', meta: 'English teacher' })]),
    ],
    site: { ...DEFAULT_SITE, templateId: 'maison' },
  },
}

/* ------------------------------ Vertex: a builder ------------------------------ */
const v = build('vertex')
const kai: ExampleFolio = {
  id: 'kai-okafor',
  templateId: 'vertex',
  name: 'Kai Okafor',
  focus: 'Robotics and software',
  level: 'Year 11',
  summary: 'An engineer’s Folio as a live system: builds, the team behind them, and what each one taught.',
  highlights: ['Projects', 'Skills', 'Certifications'],
  doc: {
    about: {
      name: 'Kai Okafor',
      headline: 'Robotics, code and things that move',
      intro: 'I like problems where software has to deal with the real world: motors that slip, sensors that lie, batteries that run out. I build small robots and the tools around them, and I write down what went wrong so the next build is better.',
      school: 'Northfield Academy',
      level: 'Year 11',
      location: 'Manchester, United Kingdom',
    },
    content: {
      projects: [
        v.project('Line-Following Rover', 'A two-wheeled rover that follows a track using five reflectance sensors and a tuned PID loop. The third chassis finally completed the course without leaving the line.', pic('board', 4 / 5, 'A circuit board seen from above'), '2025', 'Robotics', ['Python', 'PID control', 'Soldering'], 'Lap time improved from 41 to 19 seconds over three versions.'),
        v.project('Greenhouse Monitor', 'A sensor node for the school greenhouse that logs temperature, humidity and soil moisture every ten minutes and charts them on a small web page.', pic('data', 3 / 2, 'Charts drawn on a dark screen'), '2024', 'Embedded systems', ['Microcontrollers', 'JavaScript', 'Data logging']),
        v.project('Timetable Solver', 'A program that builds a clash-free rehearsal timetable for the school production from everyone’s availability. It replaced a spreadsheet that took a teacher a weekend.', pic('forms', 3 / 2, 'Coloured geometric forms'), '2024', 'Software', ['Python', 'Constraint solving']),
        v.project('Printed Gripper', 'A 3D-printed two-finger gripper driven by one servo, designed to pick up a ping-pong ball without crushing it.', pic('sphere', 4 / 5, 'A sphere resting on a plinth'), '2023', 'Mechanical design', ['CAD', '3D printing']),
      ],
      achievements: [
        v.achievement('Regional Robotics Challenge, second place', 'Northern Schools Robotics League', '2025', 'Team of four; I wrote the control software for the rover.'),
        v.achievement('Young Engineers Award, bronze', 'Institute of Young Engineers', '2024', 'For the greenhouse monitor and its written build log.'),
        v.achievement('School Science Fair, best in technology', 'Northfield Academy', '2023', 'Awarded for the printed gripper.'),
      ],
      skills: [
        v.skill('Python', 'Software', 'Control loops, data analysis and small tools.'),
        v.skill('JavaScript', 'Software', 'Dashboards for the data my devices collect.'),
        v.skill('Electronics', 'Hardware', 'Reading schematics, soldering and debugging with a multimeter.'),
        v.skill('CAD', 'Hardware', 'Designing printable parts with sensible tolerances.'),
        v.skill('Technical writing', 'Communication', 'Build logs that someone else could follow.'),
      ],
      leadership: [v.leadership('Software lead', 'Northfield Robotics Team', '2024 – 2025', 'I plan the software work for a team of nine and review every change before a competition.', 'Introduced a test track day a week before each event.')],
      experiences: [
        v.experience('Summer placement', 'Calder Engineering Workshop', '2025', 'Two weeks in a small workshop that builds test rigs, helping to wire and document a rig.'),
        v.experience('Peer tutor', 'Northfield Code Club', '2023 – 2025', 'Teaching younger students their first programs on Thursday lunchtimes.', 'Wrote the club’s six-week starter course.'),
      ],
      interests: [
        v.interest('Model rocketry', 'Small solid-fuel rockets with an altimeter on board. I am trying to predict the apogee before launch.', pic('ripples', 4 / 5, 'Concentric ripples')),
        v.interest('Mechanical keyboards', 'Building and tuning keyboards taught me more about tolerances than any lesson.', pic('tiles', 1, 'A regular grid of square tiles')),
      ],
      extracurriculars: [
        v.activity('Chess Club', 'Team player', '2022 – 2025', 'Weekly club and the county schools league.'),
        v.activity('Five-a-side football', 'Goalkeeper', '2023 – 2025', 'Friday evening league.'),
      ],
    },
    extras: [
      v.section('certifications', 'Certifications', [
        v.item('Introduction to Programming with Python', { meta: 'Open Learning Institute', date: '2024', text: 'Twelve-week online course with a final project.' }),
        v.item('Electronics Fundamentals', { meta: 'Makers’ Guild', date: '2024', text: 'Practical course covering circuits, soldering and safety.' }),
        v.item('First Aid at Work, junior', { meta: 'Community Safety Trust', date: '2023' }),
      ]),
      v.section('learning', 'Currently Learning', [v.item('Control theory', { meta: 'A university open course', date: '2025', text: 'Working through the first six lectures alongside the rover.' }), v.item('Rust', { meta: 'Self-taught', date: '2025', text: 'Rewriting the timetable solver to see what changes.' })]),
    ],
    site: { ...DEFAULT_SITE, templateId: 'vertex' },
  },
}

/* ------------------------------ Linen: a well-rounded student ------------------------------ */
const l = build('linen')
const noor: ExampleFolio = {
  id: 'noor-haddad',
  templateId: 'linen',
  name: 'Noor Haddad',
  focus: 'Science, sport and community',
  level: 'Year 10',
  summary: 'A balanced Folio on one clear grid: a science project, a sports captaincy and steady volunteering.',
  highlights: ['Projects', 'Experiences', 'Extracurriculars'],
  doc: {
    about: {
      name: 'Noor Haddad',
      headline: 'Curious about most things, committed to a few',
      intro: 'I split my time between the lab, the pool and the community garden. I have not picked one path yet, and this Folio is where I keep track of the work I am proud of while I find out.',
      school: 'Riverside High School',
      level: 'Year 10',
      location: 'Leeds, United Kingdom',
    },
    content: {
      projects: [
        l.project('River Water Study', 'A six-week study of water quality at four points along our local river. We tested weekly for nitrates, pH and clarity, and presented the results to the parish council.', pic('ripples', 4 / 5, 'Ripples spreading on water'), '2025', 'Science', ['Field sampling', 'Data analysis'], 'The council agreed to add a testing point upstream.'),
        l.project('Community Garden Planner', 'A planting calendar and bed map for the shared garden, so volunteers know what goes where and when.', pic('leaves', 4 / 5, 'Green leaves in close view'), '2024', 'Design', ['Planning', 'Illustration']),
        l.project('Bridge in Balsa', 'A balsa-wood bridge built for a physics challenge. It held 14 kg at a weight of 62 g.', pic('arches', 3 / 2, 'A row of model arches'), '2024', 'Physics', ['Model making', 'Testing']),
      ],
      achievements: [
        l.achievement('Science Fair, highly commended', 'Yorkshire Schools Science Forum', '2025', 'For the river water study.'),
        l.achievement('County swimming finals, 200m freestyle', 'County Schools Swimming Association', '2024', 'Qualified and placed fifth.'),
        l.achievement('Headteacher’s Award for Service', 'Riverside High School', '2024', 'For two years of volunteering at the community garden.'),
      ],
      skills: [
        l.skill('Data analysis', 'Academic', 'Turning weeks of measurements into a chart that makes one clear point.'),
        l.skill('Scientific writing', 'Academic', 'Reports with a method someone else could repeat.'),
        l.skill('Team organisation', 'Working with people', 'Rotas, reminders and making sure nobody is left out.'),
        l.skill('Arabic and English', 'Languages', 'Fluent in both; I translate for the garden’s newsletter.'),
      ],
      leadership: [l.leadership('Captain', 'Riverside Swim Team', '2024 – 2025', 'I lead warm-ups, set the relay order and look after new swimmers.', 'Started a buddy system for the youngest members.')],
      experiences: [
        l.experience('Volunteer', 'Hollin Lane Community Garden', '2023 – 2025', 'Saturday sessions planting, watering and running the seed swap.'),
        l.experience('Work shadowing', 'Leeds Water Laboratory', '2025', 'Two days shadowing a technician who tests drinking water.'),
      ],
      interests: [
        l.interest('Open-water swimming', 'Cold lakes, early mornings and a flask of tea afterwards.', pic('bands', 3 / 2, 'Horizontal bands of land and sky')),
        l.interest('Baking bread', 'I keep a notebook of every loaf and what I would change.', pic('forms', 3 / 2, 'Rounded abstract forms')),
        l.interest('Astronomy', 'A second-hand telescope and a list of things I have managed to find.', pic('sphere', 4 / 5, 'A pale sphere')),
      ],
      extracurriculars: [
        l.activity('Swim Team', 'Captain', '2022 – 2025', 'Four training sessions a week and regional galas.'),
        l.activity('School Orchestra', 'Second violin', '2022 – 2025', 'Weekly rehearsals and two concerts a year.'),
        l.activity('Eco Committee', 'Member', '2023 – 2025', 'Recycling audits and the annual clean-up day.'),
      ],
    },
    extras: [
      l.section('volunteering', 'Volunteering', [l.item('Seed swap organiser', { meta: 'Hollin Lane Community Garden', date: '2024 – 2025', text: 'Two swaps a year, about sixty visitors each.' }), l.item('Junior gala timekeeper', { meta: 'Riverside Swim Club', date: '2023 – 2025' })]),
      l.section('contact', 'Contact', [l.item('School email', { link: 'student@example.org', text: 'For teachers and programme organisers' })], 'I am happy to talk about the river study or the community garden.'),
    ],
    site: { ...DEFAULT_SITE, templateId: 'linen' },
  },
}

/* ------------------------------ Monarch: debate and policy ------------------------------ */
const o = build('monarch')
const tomas: ExampleFolio = {
  id: 'tomas-rivera',
  templateId: 'monarch',
  name: 'Tomás Rivera',
  focus: 'Debate, economics and policy',
  level: 'Year 11',
  summary: 'A Folio drafted as a charter: offices held on one ruler, research set out clause by clause.',
  highlights: ['Leadership', 'Achievements', 'Publications'],
  doc: {
    about: {
      name: 'Tomás Rivera',
      headline: 'Debater, and a student of how decisions get made',
      intro: 'I am interested in the gap between a good argument and a good decision. I debate, I chair a youth council committee, and I am learning enough economics to know when a confident claim has nothing underneath it.',
      school: 'St Aldric’s College',
      level: 'Year 11',
      location: 'Edinburgh, United Kingdom',
    },
    content: {
      projects: [
        o.project('The Bus Fare Question', 'A policy paper on free bus travel for under-18s in our city: what it would cost, who would benefit, and what the council would have to give up. Written for the youth forum and presented to two councillors.', pic('data', 3 / 2, 'Charts on a dark background'), '2025', 'Policy paper', ['Research', 'Cost analysis'], 'The transport committee asked for a follow-up on rural routes.'),
        o.project('Model Assembly', 'A one-day model assembly for sixty students from five schools, with committees, amendments and a final vote. I wrote the rules of procedure and chaired the closing session.', pic('stage', 3 / 2, 'A stage set with chairs'), '2024', 'Event', ['Chairing', 'Procedure']),
        o.project('Pocket Money Index', 'A survey of what 200 students are paid in pocket money and what they spend it on, tracked over two terms as a simple price index.', pic('tiles', 1, 'A grid of tiles'), '2024', 'Economics', ['Survey design', 'Statistics']),
      ],
      achievements: [
        o.achievement('National Schools Debating Championship, semi-finalist', 'Schools Debating Union', '2025', 'Reached the last four from 128 teams.'),
        o.achievement('Best Speaker, Lothian Regional Final', 'Schools Debating Union', '2024', 'Awarded by a panel of five adjudicators.'),
        o.achievement('Young Economist Essay Prize, runner-up', 'Caledonian Economics Society', '2024', 'For an essay on why bus fares are harder to set than they look.'),
        o.achievement('Model Assembly, Outstanding Chair', 'Edinburgh Schools Forum', '2024', 'Voted by delegates.'),
      ],
      skills: [
        o.skill('Public speaking', 'Advocacy', 'Seven-minute speeches with fifteen minutes of preparation.'),
        o.skill('Chairing', 'Advocacy', 'Keeping a room of sixty to time and to the point.'),
        o.skill('Research', 'Analysis', 'Finding the original source rather than the article about it.'),
        o.skill('Statistics', 'Analysis', 'Averages, spread, and knowing when a sample is too small.'),
        o.skill('Spanish', 'Languages', 'Spoken at home; I read the news in both languages.'),
      ],
      leadership: [
        o.leadership('Captain', 'St Aldric’s Debating Society', '2024 – 2025', 'I run training for thirty members and select teams for competitions.', 'Started a novice league so first-years debate from their first term.'),
        o.leadership('Committee chair, transport', 'Lothian Youth Forum', '2023 – 2025', 'I chair a committee of eight that advises on travel for young people.'),
      ],
      experiences: [
        o.experience('Work experience', 'Office of a city councillor', '2025', 'A week answering letters, sitting in on surgeries and summarising committee papers.'),
        o.experience('Summer school', 'Lothian Law Summer School', '2024', 'Five days of mock trials and seminars on how courts work.'),
      ],
      interests: [
        o.interest('Economic history', 'How ordinary prices changed, and what people did about it.', pic('arches', 3 / 2, 'A colonnade of arches')),
        o.interest('Long-distance running', 'Ten kilometres most Sundays. It is where the speeches get written.', pic('bands', 3 / 2, 'A banded landscape')),
      ],
      extracurriculars: [
        o.activity('Cross-country', 'Team runner', '2022 – 2025', 'Autumn league and the city schools race.'),
        o.activity('School newspaper', 'Politics columnist', '2023 – 2025', 'A column each issue explaining one decision that affects students.'),
      ],
    },
    extras: [
      o.section('publications', 'Publications', [o.item('Why Bus Fares Are Hard', { meta: 'Caledonian Economics Society, student essays', date: '2024', text: 'Runner-up essay, published in the society’s annual collection.' }), o.item('The Bus Fare Question', { meta: 'Lothian Youth Forum papers', date: '2025', text: 'Policy paper, twelve pages.' })]),
      o.section('courses', 'Courses', [o.item('Introduction to Microeconomics', { meta: 'Open Learning Institute, short course', date: '2025' }), o.item('Critical Thinking', { meta: 'St Aldric’s College, elective', date: '2024' })]),
    ],
    site: { ...DEFAULT_SITE, templateId: 'monarch' },
  },
}

/* ------------------------------ Atelier: a designer ------------------------------ */
const a = build('atelier')
const ines: ExampleFolio = {
  id: 'ines-laurent',
  templateId: 'atelier',
  name: 'Ines Laurent',
  focus: 'Graphic design and illustration',
  level: 'Year 11',
  summary: 'A designer’s Folio as a poster series: every project printed in two inks and hung on one wall.',
  highlights: ['Projects', 'Gallery', 'Interests'],
  doc: {
    about: {
      name: 'Ines Laurent',
      headline: 'Posters, type and things printed by hand',
      intro: 'I make posters, zines and identities for people around me: the drama department, a friend’s band, the Saturday market. I like work you can hold, and I am happiest with ink on my hands.',
      school: 'Calloway School of Arts',
      level: 'Year 11',
      location: 'Brighton, United Kingdom',
    },
    content: {
      projects: [
        a.project('Festival Identity', 'The complete identity for our school arts festival: a poster series, programme, wristbands and wayfinding, all built from three shapes and two inks.', pic('forms', 3 / 2, 'Overlapping geometric forms'), '2025', 'Identity', ['Screen printing', 'Layout'], 'Printed in an edition of 200.'),
        a.project('Paper Cities', 'A series of paper models of imagined buildings, photographed as if they were real places.', pic('arches', 3 / 2, 'A paper model of arches'), '2024', 'Model making', ['Paper craft', 'Photography']),
        a.project('Still Life, One Light', 'Twelve studies of a single object under a single lamp, drawn in charcoal over twelve evenings.', pic('sphere', 4 / 5, 'A sphere lit from one side'), '2024', 'Drawing', ['Charcoal', 'Observation']),
        a.project('Market Tiles', 'A repeating pattern for the Saturday market’s paper bags, cut as a lino block and printed by hand.', pic('tiles', 1, 'A repeating tile pattern'), '2024', 'Pattern', ['Lino printing']),
        a.project('Tide Tables', 'A fold-out poster that turns a year of local tide times into one continuous drawing.', pic('ripples', 4 / 5, 'Concentric ripples on water'), '2023', 'Information design', ['Illustration', 'Typography']),
      ],
      achievements: [
        a.achievement('Young Designers Showcase, selected', 'South Coast Design Week', '2025', 'Festival Identity shown alongside work from twenty schools.'),
        a.achievement('Print Prize, under-16', 'Brighton Open Print Fair', '2024', 'For the Market Tiles lino print.'),
        a.achievement('Art Scholarship', 'Calloway School of Arts', '2023', 'Awarded on entry for a portfolio of drawing and print.'),
      ],
      skills: [
        a.skill('Screen printing', 'Print', 'Two and three-colour editions, registered by hand.'),
        a.skill('Lino cutting', 'Print', 'Repeat patterns and single blocks.'),
        a.skill('Typography', 'Design', 'Setting type so it is read before it is admired.'),
        a.skill('Layout', 'Design', 'Posters, programmes and zines.'),
        a.skill('Drawing', 'Making', 'Charcoal and ink, from observation.'),
      ],
      leadership: [a.leadership('Art director', 'Calloway Arts Festival', '2025', 'I led a team of six designing everything the festival printed.', 'Set one grid and two inks so the whole festival looked like one event.')],
      experiences: [
        a.experience('Studio assistant', 'Harbour Print Workshop', '2024 – 2025', 'Saturday mornings cleaning screens, mixing ink and helping run open sessions.'),
        a.experience('Market stall', 'North Laine Saturday Market', '2024', 'Sold my own prints and cards at four markets.', 'Learned to price work and talk about it.'),
      ],
      interests: [
        a.interest('Found type', 'I photograph hand-painted shop signs before they are replaced.', pic('board', 4 / 5, 'A dense pattern of lines')),
        a.interest('Sea swimming', 'Most mornings from May to October.', pic('bands', 3 / 2, 'Bands of sea and sky')),
        a.interest('Houseplants', 'Drawn more often than watered.', pic('leaves', 4 / 5, 'Large green leaves')),
        a.interest('Theatre', 'Mostly for the sets and the posters.', pic('stage', 3 / 2, 'An empty lit stage')),
      ],
      extracurriculars: [
        a.activity('Life Drawing Club', 'Member', '2023 – 2025', 'Two hours every Wednesday.'),
        a.activity('School Production', 'Set painter', '2023 – 2025', 'Painted backdrops for three productions.'),
      ],
    },
    extras: [
      a.section('gallery', 'Sketchbook', [
        a.item('Colour tests', { media: pic('forms', 3 / 2, 'Colour tests'), text: 'Two inks, every overlap.' }),
        a.item('Signs, North Laine', { media: pic('board', 4 / 5, 'Photographed signage'), text: 'A page from the found-type collection.' }),
        a.item('Tide drawing', { media: pic('ripples', 4 / 5, 'Tide drawing'), text: 'First sketch for Tide Tables.' }),
        a.item('Block proof', { media: pic('tiles', 1, 'A proof of a lino block'), text: 'First pull of the Market Tiles block.' }),
      ]),
      a.section('links', 'Elsewhere', [a.item('Print shop', { link: 'example.org/prints', text: 'Editions that are still available' }), a.item('Sketchbook', { link: 'example.org/sketchbook', text: 'Work in progress' })]),
    ],
    site: { ...DEFAULT_SITE, templateId: 'atelier' },
  },
}

/** Exactly five: one example for each template. */
export const EXAMPLE_FOLIOS: ExampleFolio[] = [elena, kai, noor, tomas, ines]

export const exampleById = (id: string | undefined) => EXAMPLE_FOLIOS.find((e) => e.id === id)
