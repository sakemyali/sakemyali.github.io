export const posts = [];

export const paper = {
  year: "2027",
  title: "Quantifying Layered Security Overhead in Explainable Machine Learning Fraud Detection Systems",
  authors: "Moulay Ali El Idrissi, Richard Otuka and Augustine O. Nwajana",
  venue: "Book chapter in Secure Software Engineering in AI and Cloud Native Architectures (IGI Global). In production.",
  desc: "We measured what each security layer adds to the latency of a FastAPI trading service, switching the layers on one at a time across eleven configurations. Apart from the fraud scoring, no layer added more than half a millisecond to a request, though TLS 1.3 cost about 1.1 ms whenever a new connection was opened, and the scoring depended on the model, about 5 ms per order for an Isolation Forest against about 0.5 ms for gradient-boosted trees.",
};
