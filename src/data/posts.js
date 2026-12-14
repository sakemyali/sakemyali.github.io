export const posts = [];

export const paper = {
  year: "2026",
  title: "Quantifying Layered Security Overhead in Explainable Machine Learning Fraud Detection Systems",
  authors: "Moulay Ali El Idrissi, Richard Otuka and Augustine O. Nwajana",
  venue: "Book chapter in Secure Software Engineering in AI and Cloud Native Architectures. In production.",
  desc: "Measures what each security layer adds to request latency in a FastAPI trading service on PostgreSQL 18 with pg_tde, switching layers on one at a time across eleven configurations under k6 load. In mean latency over 22 paired runs, TLS 1.3 added about 0.03 ms to a read (not significant) and about 1.1 ms to a new connection, encryption at rest made no measurable difference, JWT verification added about 0.09 ms to a read and the jti revocation lookup about 0.15 ms. Inline Isolation Forest scoring added about 5.0 ms to each order, where gradient-boosted trees added about 0.5 ms.",
};
