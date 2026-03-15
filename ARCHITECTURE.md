# Architecture & scaling decisions

## 1. How would you scale this to 100k users?

Currently, the system uses a single Node.js instance and a local SQLite database, which is sufficient for a minimum viable product but creates a bottleneck at scale. To scale to 100k users:
- **Move to a Distributed Database**: Replace SQLite with PostgreSQL or MongoDB. A relational database like PostgreSQL handles concurrent connections and higher write throughput required by 100k users.
- **Horizontal Scaling**: Containerize the Node.js Express backend using Docker and orchestrate with Kubernetes. Use a Load Balancer (like AWS ALB or Nginx) to distribute traffic across many backend container instances.
- **Microservices**: Separate the LLM analysis processing from the core CRUD journal API. Introduce a message queue (like RabbitMQ or AWS SQS) to make analysis asynchronous and non-blocking for the high-volume API requests.

## 2. How would you reduce LLM cost?

LLM API calls can become expensive at scale. Here are the strategies strictly for cost management:
- **Aggressive Caching**: As demonstrated in this MVP, caching exact string matches prevents duplicate API calls. This can be extended to caching semantic similarities using cheap local embeddings (e.g. `sentence-transformers`), avoiding calls for conceptually identical texts.
- **Use Smaller/Cheaper Models**: Shift from larger models to heavily optimized fast models. In this project, `gemini-2.5-flash` is used as it is heavily cost-optimized. Alternatively, host small open-source models (like Llama 3 8B or Mistral 7B v0.3) on dedicated instances.
- **Batch Processing**: Instead of analyzing entries one by one, batch 10-20 journal entries into a single LLM prompt during off-peak hours to save on per-request token overhead.

## 3. How would you cache repeated analysis?

To prevent unnecessary API calls to the LLM for text that has already been analyzed:
- **Current Implementation**: The text is hashed using the SHA-256 algorithm. The `{ text_hash, emotion, keywords, summary }` object is then stored in the `analyses` tables. Before calling the LLM, the backend hashes the incoming text and quickly looks it up against the `text_hash` primary key. If a hit occurs, the cached data is returned instantly.
- **Advanced Caching at Scale**: In a distributed system with 100k users, I would integrate Redis or Memcached as a distributed caching layer before the database to provide sub-millisecond lookup times for repeated text hashes entirely in memory.

## 4. How would you protect sensitive journal data?

Mental health reflections are highly sensitive Personal Identifiable Information (PII) and require strong protections:
- **Encryption at Rest**: Implement AES-256 encryption on to the database storage volumes, and specifically encrypt the `text` column in the database using Application-Level Encryption so even DB admins cannot arbitrarily read entries.
- **Encryption in Transit**: Enforce strict TLS 1.3 for all frontend-to-backend and backend-to-database communication.
- **PII Scrubbing**: Before transmitting any text to a third-party LLM for analysis, implement a lightweight local scrubbing mechanism (using regex or NLP libraries like Presidio) to automatically mask names, locations, and other identifying entities.
- **Strict Authorization**: Secure endpoints by enforcing JWT (JSON Web Tokens) or session cookies ensuring users can only read or analyze their own `userId` journals, coupled with strict CORS policies.
- **Rate Limiting**: Used `express-rate-limit` to heavily throttle IP requests (100 per 15 mins), defending against DoS attacks or excessive LLM inference cost injection loops.
