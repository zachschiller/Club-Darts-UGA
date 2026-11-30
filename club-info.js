/* ==========================================================================
   CLUB INFO: edit this file to update the website.

   - Anything inside [square brackets] is a placeholder. It shows up
     highlighted in yellow on the site until you replace it. Type the real
     info and delete the brackets.
   - Keep the quotes and commas exactly where they are.
   - Leave a link as "" (empty) if you don't have it yet.
   ========================================================================== */

window.CLUB = {
  // Banner across the top of every page. Set to "" to hide it.
  announcement: "First club night of the semester is this Tuesday",

  meeting: {
    when: "Check GroupMe",
    where: "",
    bring: "Nothing. We have darts you can borrow",
  },

  contact: {
    email: "clubdartsatuga@gmail.com",
    instagramHandle: "@ugaclubdarts",
    instagramUrl: "https://www.instagram.com/ugaclubdarts",
    groupMeUrl: "https://groupme.com/join_group/112509867/s1zeFM2N", // GroupMe invite link
    involvementNetworkUrl: "https://uga.campuslabs.com/engage/organization/clubdartsatuga", // the club's UGA Involvement Network page
  },

  // Dues on the Join page. Leave a line as "" to hide that row.
  dues: {
    amount: "Free",
    period: "", // e.g. "per semester"
    howToPay: "", // e.g. "Venmo @club-handle"
    covers: "", // e.g. "boards, darts, tournament fees"
  },

  foundedYear: "2026",

  officers: [
    { role: "President", name: "Abhi Pulipati", bio: "Junior, Finance and MIS" },
    { role: "Vice President", name: "Calin Trabue", bio: "Junior, Management" },
    { role: "Treasurer", name: "Rex Tillman", bio: "Junior, Economics" },
    { role: "Event Coordinator", name: "Zach Taranto", bio: "Junior, Pre-Med" },
  ],

  // Featured events on the Events page. The Google Calendar shows everything else.
  events: [
    { date: "11/17", title: "Weekly club night", time: "7:00pm", place: "MLC" },
    { date: "11/24", title: "Beginner night", time: "7:00pm", place: "Dooleys" },
    { date: "12/1", title: "Club tournament", time: "8:00pm", place: "TBD" },
  ],

  faq: [
    { q: "Do I need any experience?", a: "No. Beginners are welcome and we'll show you how to throw." },
    { q: "Do I need my own darts?", a: "No, we have darts to borrow" },
    { q: "Steel-tip or soft-tip?", a: "Both" },
    { q: "How much does it cost?", a: "Free" },
    { q: "Does the club play other schools?", a: "We're working toward matches against darts clubs at other colleges." },
    { q: "How do I join?", a: "Fill out the interest form on the Join page, join the group chat, and come to a club night." },
  ],

  // Paste these once the club's Google account exists (steps in README.md).
  googleCalendarEmbedUrl: "https://calendar.google.com/calendar/embed?src=clubdartsatuga%40gmail.com&ctz=America%2FNew_York", // e.g. "https://calendar.google.com/calendar/embed?src=..."
  googleFormEmbedUrl: "https://docs.google.com/forms/d/e/1FAIpQLScMg8cmRkYRy9eJdMur9tvTsUSSTVVxiQ000YPrOdytx968nA/viewform?embedded=true", // e.g. "https://docs.google.com/forms/d/e/.../viewform?embedded=true"
};
