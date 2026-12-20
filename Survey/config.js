// 1. Paste your Firebase web-app config here (Project settings > Your apps).
//    These values are not secrets; Firestore security rules protect the data.
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};

// Change this when you publish a new version of the survey, so old
// responses stay separate: surveys/{SURVEY_ID}/responses/{uid}
export const SURVEY_ID = "visit-feedback-v1";

// 2. Edit the questions.
//    type: "rating" | "choice" | "multi" | "text"
//    followUps: shown in a popup when `when(answer)` returns true.
//    Follow-ups can have their own followUps.
export const questions = [
  {
    id: "dupr",
    type: "choice",
    required: true,
    prompt: "Should matches continue to be recorded for DUPR?",
    options: ["Yes", "No"],
    followUps: [
      {
        id: "duprFrequency",
        when: v => v === "Yes",
        type: "choice",
        prompt: "How often should we play DUPR recorded matches?",
        options: ["Once a month", "Every 2 weeks", "Every week as we do today"],
        placeholder: "Number of weeks per month"
      }
    ]
  },
  {
    // A block of rows. Each row = icon + small header + paragraph, answered in the Yes / No columns.
    // The answer is saved as an object: { "game-1": "Yes", "game-2": "No", ... }
    id: "games",
    type: "matrix",
    required: true,
    prompt: "Would you want to play these again?",
    rowLabel: "Game",
    columns: ["Yes", "No"],
    rows: [
      {
        id: "Keep-It-Fair",
        icon: "../icons/games/Keep-It-Fair.png",
        title: "Keep It Fair",
        text: "Partner and opponent rotation, while keeping match ups balanced by DUPR.",
        // Optional popup for this row only. Shown when the answer matches.
        followUps: [
          {
            id: "game-1_why",
            when: v => v === "No",
            type: "text",
            prompt: "Game One: what didn’t work for you?",
            placeholder: "Be honest, that’s the point"
          }
        ]
      },
      {
        id: "Ladder-Scramble",
        icon: "../icons/games/Ladder-Scramble.png",
        title: "Ladder Scramble",
        text: "Players are ranked and grouped by DUPR into divisions, with promotion / relegation occuring after 5 rounds based on results.",
      },
      {
        id: "Balance-Me-Out",
        icon: "../icons/games/Balance-Me-Out.png",
        title: "Balance Me Out",
        text: "Match ups are by gender, i.e. women vs women and men vs men, with odd rounds being mixed.",
      },
      {
        id: "Teams",
        icon: "../icons/games/Teams.png",
        title: "Teams",
        text: "Each player is allocated to a team of 5 players, partnering only players within your team against the other 2 teams of 5.",
      },
      {
        id: "Pools",
        icon: "../icons/games/Teams.png",
        title: "Pools",
        text: "Players are allocated to one of 3 groups. You play and partner people only in your group. After 5 rounds, the top players by rank are allocated to group 1, etc.",
      },
      {
        id: "Doubles-Pro",
        icon: "../icons/games/Doubles-Pro.png",
        title: "Doubles Pro",
        text: "Players are allocated a partner that they stay with throughout the event.",
        followUps: [
          {
            id: "Doubles-Pro-No",
            when: v => v === "No",
            type: "multi",
            prompt: "Would your answer change if (select as many as apply)",
            options: ["Partners were reallocated after 5 rounds", "If the event was non DUPR", "I just don't like it"]
          }
        ]
      },
      { id: "game-2", icon: "images/games/game-2.png", title: "Game Two", text: "Description of the second game." },
      { id: "game-3", icon: "images/games/game-3.png", title: "Game Three", text: "Description of the third game." },
      { id: "game-4", icon: "images/games/game-4.png", title: "Game Four", text: "Description of the fourth game." },
      { id: "game-5", icon: "images/games/game-5.png", title: "Game Five", text: "Description of the fifth game." }
    ]
  },
  {
    id: "overall",
    type: "rating",
    required: true,
    prompt: "How was your visit overall?",
    max: 5,
    lowLabel: "Poor",
    highLabel: "Great",
    followUps: [
      {
        id: "overall_issues",
        when: v => v <= 2,
        type: "multi",
        prompt: "Sorry to hear that. What went wrong?",
        options: ["Waiting time", "Staff", "Cleanliness", "Food or drink", "Price", "Something else"],
        followUps: [
          {
            id: "overall_issues_other",
            when: v => v.includes("Something else"),
            type: "text",
            prompt: "Tell us what happened",
            placeholder: "A sentence or two is plenty"
          }
        ]
      },
      {
        id: "overall_highlight",
        when: v => v === 5,
        type: "text",
        prompt: "Wonderful. What made it great?",
        placeholder: "Optional"
      }
    ]
  },
  {
    id: "visitType",
    type: "choice",
    required: true,
    prompt: "How did you order?",
    options: ["Dine in", "Takeaway", "Delivery"],
    followUps: [
      {
        id: "deliveryTime",
        when: v => v === "Delivery",
        type: "rating",
        prompt: "How was the delivery time?",
        max: 5,
        lowLabel: "Too slow",
        highLabel: "Fast",
        followUps: [
          {
            id: "deliveryLate",
            when: v => v <= 2,
            type: "choice",
            prompt: "How late was your order?",
            options: ["Up to 15 minutes", "15 to 30 minutes", "Over 30 minutes"]
          }
        ]
      }
    ]
  },
  {
    id: "liked",
    type: "multi",
    prompt: "What did you enjoy?",
    options: ["Coffee", "Food", "Staff", "Atmosphere", "Price"]
  },
  {
    id: "recommend",
    type: "choice",
    required: true,
    prompt: "Would you recommend us to a friend?",
    options: ["Yes", "Maybe", "No"],
    followUps: [
      {
        id: "recommendWhy",
        when: v => v === "No" || v === "Maybe",
        type: "text",
        prompt: "What would change your mind?",
        placeholder: "Optional"
      }
    ]
  },
  {
    id: "comments",
    type: "text",
    prompt: "Anything else we should know?",
    placeholder: "Optional"
  }
];
