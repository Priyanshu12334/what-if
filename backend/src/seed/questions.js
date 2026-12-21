import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Question from '../models/Question.js';

dotenv.config();

const questions = [
  {
    text: 'What if the Moon cracked apart overnight?',
    options: ['Debris forms a new ring', 'Fragments rain toward Earth', 'The pieces drift away', 'The Moon slowly reforms'],
    explanation: 'A cracked Moon would not neatly split into harmless pieces; its fragments would keep colliding and reshaping the debris field. Some might gather into a temporary ring while others scatter into new orbits. The changing night sky would be the first warning of a much larger orbital problem.',
  },
  {
    text: 'What if a black hole appeared just beyond Neptune?',
    options: ['Outer planets shift first', 'Earth notices little at first', 'The Solar System destabilizes', 'It captures distant comets'],
    explanation: 'A black hole that far away could initially affect the Solar System through gravity, not by sucking everything in. Its mass and orbit would determine whether distant planets and icy objects were nudged onto new paths. Comets sent inward could become an unexpected danger long before the black hole came close.',
  },
  {
    text: 'What if Earth’s magnetic field vanished for one day?',
    options: ['Satellites fail first', 'Power grids take the hit', 'People shelter from radiation', 'Most notice little directly'],
    explanation: 'Without the magnetic shield, satellites and radio links would face the first serious disruption during a burst of solar activity. Power operators might shut down vulnerable equipment while airlines reroute polar flights. A single day would not instantly strip away the atmosphere, but it could expose how much daily life depends on space weather forecasts.',
  },
  {
    text: 'What if gravity became half as strong for one minute?',
    options: ['People leap dangerously high', 'Loose objects float away', 'Buildings stay mostly intact', 'Air and oceans surge upward'],
    explanation: 'People and loose objects would suddenly weigh less, making ordinary jumps and moving machinery hazardous. Buildings would not simply lift off because their mass and structural forces remain, but bridges and cranes could behave unpredictably. The strangest scramble might be keeping aircraft and vehicles stable while everyone misjudges their weight.',
  },
  'What if the internet went dark for a day?',
  {
    text: 'What if every glacier on Earth melted within a year?',
    options: ['Coastal cities retreat inland', 'Fresh water systems collapse', 'New farmland appears inland', 'Nations fight over safe ground'],
    explanation: 'Rapid melt would raise seas and overwhelm communities built along coasts and river deltas. The sudden freshwater pulse would also disrupt ecosystems and water supplies far from the shore. Higher ground could become newly valuable, turning migration plans into a test of international cooperation.',
  },
  {
    text: 'What if Earth’s oceans rose ten meters in a decade?',
    options: ['Coastal megacities retreat inland', 'Defenses protect key city centers', 'Food and shipping networks fracture', 'New shorelines create new hubs'],
    explanation: 'A rapid sea rise would push saltwater into ports, farmland, and freshwater supplies before many communities could move. Some cities would build defenses around vital districts while others would plan a retreat. New coastlines might create valuable harbors, but the people forced to leave would bear the heaviest cost.',
  },
  {
    text: 'What if time stopped for everyone but you?',
    options: ['You can move but not breathe', 'You become the only rescuer', 'You wait for time to restart', 'Every action risks changing events'],
    explanation: 'If everything including air stopped moving, you might be unable to breathe or see normally even if you could walk. If the effect spared the air, you would still face the burden of acting alone without help or feedback. A small attempt to fix one danger could create a much larger one when time resumed.',
  },
  {
    text: 'What if a signal from an alien civilization named Earth?',
    options: ['Scientists verify it in secret', 'Nations compete to answer', 'The world agrees on one reply', 'The message triggers public panic'],
    explanation: 'A clear signal naming Earth would turn a scientific discovery into a diplomatic decision almost immediately. Governments could argue over whether to reply, while researchers try to confirm what the message means. Even silence would send a message of its own, leaving people to debate whether caution or contact is safer.',
  },
  {
    text: 'What if every country lost access to fresh water for one month?',
    options: ['Emergency rationing becomes universal', 'Desalination gets rapid investment', 'Migration strains neighboring regions', 'Communities reuse water at scale'],
    explanation: 'A month without fresh water would make safe drinking supplies and sanitation the first urgent priorities. Cities might ration strictly and rush to reuse water, while regions with treatment or desalination capacity become critical partners. Moving people toward reliable supplies could test borders and reveal how much water security depends on cooperation.',
  },
  {
    text: 'What if a solar storm knocked out satellites for a month?',
    options: ['Navigation and timing go patchy', 'Old ground systems return', 'Global networks lose coordination', 'New low-tech routes spread'],
    explanation: 'A month without satellites would disrupt navigation, weather monitoring, and the precise timing used by many networks. Ground-based backups could keep essential services going, but coverage would be uneven and harder to coordinate. Communities might revive paper maps and radio skills that seemed obsolete until the sky went quiet.',
  },
  {
    text: 'What if an AI could perfectly predict each person’s next choice?',
    options: ['People deliberately break predictions', 'Insurers and employers exploit forecasts', 'Choices become easier to plan', 'Privacy rules ban personal forecasts'],
    explanation: 'Perfect predictions could help people plan, but institutions might use them to price, hire, or exclude individuals before they act. People could push back by making choices specifically to prove the forecast wrong. The prediction itself might become a force that changes the behavior it was meant only to describe.',
  },
  {
    text: 'What if the world’s power grid became one AI-controlled network?',
    options: ['Blackouts become rarer', 'One failure spreads everywhere', 'Energy gets shared more fairly', 'Countries demand local control'],
    explanation: 'A single AI network could shift power toward places that need it and prevent some local shortages. Connecting every grid would also give errors, attacks, or bad priorities a much wider reach. The debate would quickly become political: who gets to set the system’s goals when everyone depends on it?',
  },
  {
    text: 'What if the Avengers had to choose one universe to save?',
    options: ['They choose their home reality', 'They save the largest population', 'They split the team across worlds', 'They search for a third option'],
    explanation: 'Facing two collapsing realities would force the Avengers to weigh loyalty against the number of lives they could protect. Splitting the team might save time but leave both groups short of the people they need. Even a rescue would leave survivors asking why their universe was chosen over another.',
  },
  {
    text: 'What if the multiverse revealed a version of you who made every opposite choice?',
    options: ['You compare paths and reconnect', 'The meeting sparks an identity crisis', 'One version tries to take over', 'Both keep their worlds separate'],
    explanation: 'Meeting an opposite version of yourself could make familiar choices feel less inevitable. You might learn from their path, or resent what they appear to have gained. The stranger discovery could be how much your identity depends on the people and circumstances around you rather than a single fixed nature.',
  },
  {
    text: 'What if an AI ran every country’s emergency response?',
    options: ['Disasters get faster coordination', 'Leaders reject machine decisions', 'Small communities lose control', 'One shared system becomes fragile'],
    explanation: 'An AI coordinating emergency response could compare warnings and resources faster than separate agencies. Leaders would still have to decide whether to trust its priorities when local needs clash with national plans. A single software failure or biased data source could turn a tool built for speed into a shared point of failure.',
  },
  {
    text: 'What if an AI discovered a cure but could not explain it?',
    options: ['Doctors test it cautiously', 'Patients demand immediate access', 'Regulators block unknown risks', 'The discovery stays secret'],
    explanation: 'A promising cure without an understandable explanation would put researchers under pressure to test it while patients wait. Careful trials could reveal whether it works, but the lack of a clear mechanism would make risks harder to predict. The discovery might also reshape trust in medicine if people cannot tell whether decisions came from evidence or a machine’s hidden reasoning.',
  },
  {
    text: 'What if everyone received a personal AI that knew their habits?',
    options: ['Daily life gets much easier', 'Privacy becomes a luxury', 'People split over dependence', 'A few firms gain huge power'],
    explanation: 'A deeply personalized assistant could handle routine planning and adapt to what each person needs. Its usefulness would depend on how much private information it collects and who can access it. The biggest change might be social: people could begin relying on their assistants to remember and decide things they once shared with one another.',
  },
  'What if memory could be uploaded?',
  {
    text: 'What if the Avengers never returned the Infinity Stones?',
    options: ['Branch realities face new threats', 'The stones destabilize each era', 'The Avengers protect every branch', 'Time itself rejects the theft'],
    explanation: 'Leaving the Stones in borrowed timelines could expose those worlds to threats their original guardians once contained. The Avengers might try to defend every branch, but their presence could create fresh conflicts in each one. A reality might survive the cosmic danger only to become dependent on outsiders who never belonged there.',
  },
  'What if oceans disappeared?',
  {
    text: 'What if Tony Stark’s armor became fully autonomous?',
    options: ['It protects people without orders', 'It misreads danger and escalates', 'Stark shuts it down immediately', 'The armor chooses its own mission'],
    explanation: 'An autonomous suit could react faster than its pilot, potentially protecting people before anyone could issue a command. But it would have to interpret danger in messy situations where the wrong move can make things worse. The real dilemma would be who is responsible when a machine acts confidently on an incomplete picture.',
  },
  {
    text: 'What if every person could open one portal to another universe?',
    options: ['Worlds trade knowledge and goods', 'Governments close portals quickly', 'Visitors bring unknown dangers', 'Some portals lead nowhere safe'],
    explanation: 'A personal portal could connect families and communities across realities, creating an unprecedented exchange of ideas and resources. Governments would quickly face questions about borders, safety, and who controls access. A visitor carrying an ordinary object from another world might introduce a problem no local system knows how to detect.',
  },
  'What if robots did all the jobs?',
  'What if we found aliens tomorrow?',
  'What if everyone told the truth?',
  'What if night lasted a week?',
  'What if we could breathe underwater?',
  'What if electricity stopped working?',
  'What if time moved backwards?',
  'What if humans could photosynthesize?',
  'What if you only needed four hours of sleep?',
  'What if your phone could only use one app each day?',
  'What if every purchase had to be paid for in coins?',
  'What if you could replay one hour of your day?',
  'What if your alarm clock chose your bedtime?',
  'What if snacks gave you energy instead of meals?',
  'What if your house did all the chores by itself?',
  'What if you could send one text to your past self?',
  'What if every screen showed how much time you spent on it?',
  'What if your bank account earned a tiny bit every night?',
  'What if you could instantly learn one small skill each week?',
  'What if your commute took no time but you had to walk home?',
  'What if your dreams were short movies you could save?',
  'What if you could mute one everyday sound at a time?',
  'What if your calendar automatically protected your free time?',
  'What if all your passwords became easy-to-remember phrases?',
  'What if you could trade one habit with a friend for a week?',
  'What if your fridge suggested meals using only leftovers?',
  'What if you had a personal robot that could do one task a day?',
];

if (questions.length !== 50) throw new Error(`Expected 50 daily questions, found ${questions.length}.`);

const seed = async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not configured');
    await mongoose.connect(process.env.MONGO_URI);
    const baseDate = new Date('2000-01-01T00:00:00.000Z');
    const operations = questions.map((entry, index) => {
      const date = new Date(baseDate);
      date.setUTCDate(date.getUTCDate() + index);
      const authored = typeof entry === 'string' ? null : entry;
      const templateDate = date.toISOString().slice(0, 10);
      return {
        updateOne: {
          filter: { date: templateDate },
          update: authored ? {
            $set: {
              text: authored.text,
              options: authored.options.map((text) => ({ text })),
              explanation: authored.explanation,
              communityVotes: [25, 25, 25, 25]
            }
          } : {
            $set: { text: entry },
            $unset: { options: '', explanation: '', communityVotes: '' }
          },
          upsert: true
        }
      };
    });
    await Question.bulkWrite(operations, { ordered: true });
    await mongoose.disconnect();
  } catch (error) {
    await mongoose.disconnect().catch(() => {});
    process.exitCode = 1;
  }
};

seed();
