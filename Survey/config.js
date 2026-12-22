// 1. Paste your Firebase web-app config here (Project settings > Your apps).
//    These values are not secrets; Firestore security rules protect the data.
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export firebaseConfig = {
  apiKey: "AIzaSyAgn243RAAjeXauxHasogVAYBthAJcKs2k",
  authDomain: "picklemania-431d0.firebaseapp.com",
  projectId: "picklemania-431d0",
  storageBucket: "picklemania-431d0.firebasestorage.app",
  messagingSenderId: "519244971332",
  appId: "1:519244971332:web:c90c1fd039263e38eaeb11",
  measurementId: "G-NBLNSZSCZP"
};

// Change this when you publish a new version of the survey, so old
// responses stay separate: surveys/{SURVEY_ID}/responses/{uid}
export const SURVEY_ID = "year-in-review-2026";

// 2. Edit the pages and their questions. Each page has a title and a list of questions.
//    type: "rating" | "choice" | "multi" | "text" | "matrix"
//    followUps: shown in a popup when `when(answer)` returns true.
//    Follow-ups can have their own followUps.
//    Every `id` must be unique across the whole survey and contain NO SPACES.
// Pages show one at a time with Back / Next buttons;
// the Next button becomes Submit on the last page.
export const pages = [
  {
    title: "DUPR recording",
    intro: "Outside of moving to 3 courts, probably our biggest change was we started recording each week’s results in DUPR.",
    questions: [
      {
        id: "dupr",
        type: "choice",
        required: true,
        prompt: "Should we continue recording matches for DUPR?",
        options: ["Yes", "No"],
        followUps: [
          {
            id: "dupr-frequency",
            when: v => v === "Yes",
            type: "choice",
            prompt: "How often should we record matches for DUPR ratings?",
            options: ["Weekly", "Every 2 weeks", "Once a month"]
          },
          {
            id: "dupr-no",
            when: v => v === "No",
            type: "choice",
            prompt: "Would your answer change if DUPR was just done periodically, i.e. NOT weekly?",
            options: ["Yes", "No"],
            followUps: [
              {
                id: "dupr-yes",
                when: v => v === "Yes",
                type: "choice",
                prompt: "How often should we record matches for DUPR ratings?",
                options: ["Weekly", "Every 2 weeks", "Once a month"]
              }
            ]
          }
        ]
      }
    ]
  },
  {
    title: "The games we played",
    intro: "Throughout the year we played the following games.",
    questions: [
      {
        id: "games",
        type: "matrix",
        required: true,
        prompt: "Would you want to play these again?",
        rowLabel: "Game",
        columns: ["Yes", "No"],
        rows: [
          {
            id: "keep-it-fair",
            icon: "../icons/games/Keep-It-Fair.png",
            title: "Rotations",
            text: "Focus was on rotating partners and opponents.",
            // Optional popups for this row only. Shown when the answer matches.
            followUps: [
              {
                id: "keep-it-fair-yes",
                when: v => v === "Yes",
                type: "choice",
                prompt: "Rotations: should DUPR be incorporated to ensure partnerships and match ups are balanced?",
                options: ["Yes, balance matches", "No, just rotate"]
              },
              {
                id: "keep-it-fair-no",
                when: v => v === "No",
                type: "choice",
                prompt: "Rotations: would you play it if the matches were balanced by DUPR?",
                options: ["Yes, I’d play it then", "No, still not for me"]
              }
            ]
          },
          {
            id: "ladder-scramble",
            icon: "../icons/games/Ladder-Scramble.png",
            title: "Ladder Scramble",
            text: "Players were divided into 3 groups based on DUPR. After 5 rounds, 2 were promoted and 2 relegated."
          },
          {
            id: "pools",
            icon: "../icons/games/Pools.png",
            title: "Pools",
            text: "Players were allocated to a group based on a draft. After 5 rounds, the top 5 were allocated to court 1, etc."
          },
          {
            id: "balance-me-out",
            icon: "../icons/games/Balance-Me-Out.png",
            title: "Gender Based",
            text: "Works when we have a ratio by gender of 3:2. In each 5 round block, 3 matches would be male / male and female / female, while 2 rounds would be mixed."
          },
          {
            id: "teams",
            icon: "../icons/games/Teams.png",
            title: "Teams",
            text: "Players are drafted into a team, whereby you partner ONLY players in your team against other teams, i.e. Team A players vs Team B & Team C."
          }
        ]
      }
    ]
  },
  {
    title: "Doubles Pro",
    intro: "Probably the game that elicited the most feedback through the year was Doubles Pro, where you were allocated a single partner.",
    questions: [
      {
        id: "doubles-pro",
        type: "choice",
        required: true,
        prompt: "Should we keep it in the rotation?",
        options: ["Yes", "No"],
        followUps: [
          {
            id: "doubles-pro-no",
            when: v => v === "No",
            type: "multi",
            prompt: "Would your answer change if... (select all that apply)",
            options: ["A Partner redraw occurred after 5 rounds", "Matches were not recorded for DUPR", "No, my answer would stay the same"]
          },
          {
            id: "doubles-pro-yes",
            when: v => v === "Yes",
            type: "choice",
            prompt: "Should there be a partner redraw after 5 rounds?",
            options: ["Yes", "No"],
          }
        ]
      }
    ]
  },
  {
    title: "King Of The Court",
    intro: "We only played 1 King Of The Court type game during the year. The game we played was called Survivor.",
    questions: [
      {
        id: "king-of-the-court",
        type: "matrix",
        required: true,
        prompt: "Should we add these into the rotation to give us more game variety?",
        rowLabel: "Game",
        columns: ["Yes", "No"],
        rows: [
          {
            id: "kings-queens",
            icon: "../icons/games/Kings-Queens.png",
            title: "Kings and Queens",
            text: "Traditional king of the court played everywhere.",
          },
          {
            id: "survivor",
            icon: "../icons/games/Survivor.png",
            title: "Survivor",
            text: "Winners stay together on top court only."
          },
          {
            id: "bridge-the-gap",
            icon: "../icons/games/Bridge-The-Gap.png",
            title: "Bridge The Gap",
            text: "Winners go up a court, losers go down, just like King Of The Court. BUT, pairings on those courts is balanced out by DUPR in order to get the best matchup."
          },
          {
            id: "snakes-and-ladders",
            icon: "../icons/games/Snakes-And-Ladders.png",
            title: "Snakes And Ladders",
            text: "Similar to King Of The Court, except if you lose on the top court you are relegated to the bottom ranked court."
          },
        ]
      }
    ]
  },
  {
    title: "Rx3",
    intro: "During the year, there was a booking issue where we had 12 players available for 2 courts. We played Rx3, a 3-person team event where players rotate on and off every game, playing to an aggregate of 5 points. It is a NON DUPR type game.",
    questions: [
      {
        id: "rx3",
        type: "choice",
        required: true,
        prompt: "Should we play this game on the odd occasion, like at Christmas or some other event?",
        options: ["Yes", "No"]
      }
    ]
  },
  {
    title: "Block Winners",
    intro: "It’s been suggested that we recognise the winners of each block of events, e.g. month, etc.",
    questions: [
      {
        id: "best-and-fairest",
        type: "choice",
        required: true,
        prompt: "Should we have a block of events overall winner?",
        options: ["Yes", "No"],
        followUps: [
          {
            id: "best-and-fairest-yes",
            when: v => v === "Yes",
            type: "choice",
            prompt: "How often should we do this?",
            options: ["Monthly", "Quarterly", "Twice a year", "Once a year"]
          }
        ]
      }
    ]
  },
  {
    title: "Looking ahead",
    questions: [
      {
        id: "next",
        type: "text",
        prompt: "I have other games, BUT is there anything else you would like in 2027?",
        placeholder: "Optional"
      }
    ]
  }
];