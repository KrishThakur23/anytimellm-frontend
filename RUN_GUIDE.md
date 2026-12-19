# AnytimeLLM System Run Guide & Walkthrough

AnytimeLLM is a multi-tenant business customer service agent system. It parses client documents (PDFs, text, web scrapes), registers catalogs (menus, items), and runs a LangGraph RAG agent using Google Gemini. It talks to customers through a web chat widget or a WhatsApp number linked by QR code.

This walkthrough outlines how to set up, configure, and run the backend API server, database, Next.js frontend, and the WhatsApp gateway.

---

## 🏗️ System Architecture Overview

```
                        +----------------------------+
                        |     Next.js Web Client     |
                        +--------------+-------------+
                                       | HTTP / JSON
                                       v
+-----------------------+      +-------+-------------+      +-------------------+
|   WhatsApp Gateway    |<---->|  FastAPI Backend    |<---->|  Google Gemini    |
|  (linked by QR code)  |      +---+-------------+---+      |  LangGraph Agent  |
+-----------------------+          |             |          +-------------------+
                                   | SQLAlchemy  | Pinecone / Mock
                                   v             v
                        +----------+---+     +---+----------+
                        |  PostgreSQL  |     |   Pinecone   |
                        |   Database   |     | Vector Store |
                        +--------------+     +--------------+
```

### Resilient Mock Fallbacks (Zero-Configuration Testing)
To enable local testing without immediately requiring API keys:
- **No Gemini API Key**: The agent falls back to a simulated mock LLM parser (`MockLLM` in `backend/app/services/agent/graph.py`) that handles simulated tool calls, and text embeddings fall back to a fake 768-dimension embedder.
- **No Pinecone API Key**: Vector indexing and querying automatically fall back to an in-memory database (`LocalMockVectorStore` in `backend/app/services/vector_db.py`) that scores matches by string word overlaps.

---

## 🛠️ Step-by-Step Execution Guide

Follow these steps to run AnytimeLLM locally on your Windows machine.
Clone both repositories side by side. Start each terminal in their shared parent directory.

### 📋 Prerequisites
Make sure you have the following ready on your machine or cloud account:
- **Supabase Account** (with a provisioned PostgreSQL database)
- **Node.js** v22.9+
- **Python 3.10+**

---

### Step 1: Set Up Supabase Database Connection

Instead of running a local PostgreSQL container, the AnytimeLLM system connects to your remote Supabase PostgreSQL database instance.

1. Log in to your [Supabase Dashboard](https://supabase.com).
2. Create a new project or select an existing one.
3. Navigate to **Project Settings** -> **Database**.
4. Under **Connection string**, copy the URI (URI format). 
   * *Note: For serverless execution, use the connection pooling URI (port 6543) or direct connection (port 5432) depending on network policies.*

---

### Step 2: Configure Backend Environment Variables

1. Navigate to the backend directory:
   ```powershell
   cd anytimellm-backend/backend
   ```
2. Copy the template `.env.example` file to `.env`:
   * **PowerShell**:
     ```powershell
     Copy-Item .env.example .env
     ```
   * **CMD / Command Prompt**:
     ```cmd
     copy .env.example .env
     ```
3. Open `backend/.env` in your editor and configure the parameters:
   * **Database Config**: Set `DATABASE_URL` to the connection URI copied from Supabase in Step 1.
   * **Google Gemini API Key**: Insert your API key as `GEMINI_API_KEY`. If left blank, mock chatbot responses will be used.
   * **Pinecone API Key**: Paste your `PINECONE_API_KEY` and define your index name as `PINECONE_INDEX_NAME`. Note that if using Gemini Embeddings, your Pinecone index must be created with **768 dimensions** (using cosine or dot product distance).
   * **WhatsApp Gateway Token**: Set `WHATSAPP_GATEWAY_TOKEN` to a long random value. Step 5 uses the same one. If left blank, everything works except WhatsApp.

---

### Step 3: Run the FastAPI Backend Server

1. **Activate the Virtual Environment**:
   A virtual environment (`venv`) is located inside the `backend` directory. From the `backend` directory, run the appropriate command for your terminal:
   * **PowerShell**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   * **CMD / Command Prompt**:
     ```cmd
     .\venv\Scripts\activate
     ```
   * **Git Bash / Terminal**:
     ```bash
     source venv/Scripts/activate
     ```
2. **Install Dependencies**:
   Ensure all Python packages are up-to-date:
   ```powershell
   pip install -r requirements.txt
   ```
3. **Start the FastAPI Application**:
   Run the application module to start the local development server:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```
4. **Verify Startup**:
   * Watch the console output. You should see logs indicating database tables initialization:
     ```text
     [INFO] app.main: Initializing relational database tables...
     [INFO] app.main: Database tables initialized successfully.
     ```
   * Open `http://localhost:8000/` in your browser. You should receive:
     ```json
     {
       "status": "healthy",
       "service": "AnytimeLLM Backend",
       "version": "1.0.0"
     }
     ```
   * You can access the auto-generated Swagger UI interactive documentation at `http://localhost:8000/docs`.

---

### Step 4: Run the Next.js Frontend App

1. Open a new terminal window (keep the backend server running).
2. Navigate to the frontend directory:
   ```powershell
   cd anytimellm-frontend/frontend
   ```
3. **Install Node Packages**:
   Install all dependencies listed in the frontend package configuration:
   ```powershell
   npm ci
   ```
4. **Configure Frontend Environment Variable (Optional)**:
   By default, the frontend requests `http://localhost:8000` as the backend endpoint. If your backend is running on a different port or host, create a `.env.local` file inside the `frontend` folder and specify:
   ```env
   NEXT_PUBLIC_BACKEND_URL=http://localhost:<YOUR_PORT>
   ```
5. **Start Dev Server**:
   Launch the Next.js development server:
   ```powershell
   npm run dev
   ```
6. **Open the Application**:
   Navigate to `http://localhost:3000` in your web browser.

---

### Step 5: Run the WhatsApp Gateway

This small service holds the WhatsApp links. The backend talks to it, and nothing else should.

1. Open a third terminal window and navigate to the gateway directory:
   ```powershell
   cd anytimellm-backend/whatsapp-gateway
   npm ci
   ```
2. Copy `.env.example` to `.env`, and set `WHATSAPP_GATEWAY_TOKEN` to the same value as in `backend/.env`.
3. Start it:
   ```powershell
   npm start
   ```

---

## 🧪 Verifying System Functionality

Once the servers are running:
1. **Tenant Registration**: In the web UI, register a new client business tenant.
2. **Catalog Management**: Add structural services or items (e.g. products, dental procedures, cleaning packages) with categories and pricing.
3. **Knowledge Ingestion**: Upload a text document/PDF or supply a website URL to crawl. The backend will parse the content, split it into chunks, and vector-index it (using Pinecone or mock local database).
4. **Agent Chat**: Initiate a chat in the UI chat pane. Test queries such as:
   * *"What are your cleaning services?"* (queries structural catalog database tool)
   * *"What is your return policy?"* (queries unstructured vector store tool)
   * *"Place an order for a deep cleaning package"* (uses order placement tool, creating a pending order database entry)
5. **Database verification**: You can inspect the SQLite or PostgreSQL database to confirm that tenant, document chunk metadata, catalog items, and orders are correctly persistent.

---

## 📱 Linking WhatsApp

No developer account, webhook or tunnel is needed, so this works from your laptop as well.

1. In the dashboard, open **Settings** and choose **Show QR code**.
2. On the phone, open WhatsApp and go to **Linked devices** -> **Link a device**, then scan the code.
3. Send a message to that number from another phone. It appears in **Live Chats** with the AI's reply.

Good to know:
- **This is not WhatsApp's official API.** It uses the open-source [Baileys](https://github.com/WhiskeySockets/Baileys) library to act as a linked device. WhatsApp does not approve automated use of it and can restrict or ban a number. Test with a spare number first.
- **Set `GEMINI_API_KEY` first.** Without an AI key, customers get placeholder replies from the built-in mock.
- **Use a business number.** Everyone who messages it can get an AI reply. Groups are ignored, and past chats are not imported.
- Replying from the phone pauses the AI in that chat for an hour. Replying from Live Chats pauses it until you resume it.
- If messages stop and the gateway logs `"code":405`, WhatsApp no longer accepts this version. Restart the gateway, and update `baileys` if that doesn't help.

### Running the gateway in production
- **Keep it running.** It holds an open connection for each linked number, so it needs an always-on server, not a serverless platform such as Vercel.
- **Run exactly one copy.** Two copies would keep disconnecting each other.
- **Keep `DATA_DIR` on a disk that survives deploys**, or every business has to scan again. Treat it like a password store: anyone with those files can read and send messages as the linked numbers.
- **Keep it private.** Set `HOST` and `BACKEND_URL` so that it and the backend reach each other over a private network, and don't give it a public address.

### Tests
```bash
(cd anytimellm-backend/whatsapp-gateway && npm test)
(cd anytimellm-backend/backend && python -m unittest discover -s tests -t .)
(cd anytimellm-frontend/frontend && npm run build)
```
