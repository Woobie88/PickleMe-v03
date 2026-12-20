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
        type: "rating",
        prompt: "How often should we play DUPR recorded matches?",
        options: ["Once a month", "Every 2 weeks", "Every week as we do today"],
        placeholder: "Number of weeks per month"
        lowLabel: "Week",
        highLabel: "Month"
      }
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
