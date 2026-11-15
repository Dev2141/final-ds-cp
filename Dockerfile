# =============================================================================
# NEXUSNET Production Dockerfile (Render / Railway / GCP Cloud Run)
# =============================================================================
FROM python:3.10-slim

WORKDIR /app

# Install build dependencies for postgres (psycopg2) and general packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application directories
COPY backend/ ./backend/
COPY models/ ./models/
COPY outputs/ ./outputs/
COPY data/ ./data/
COPY database/ ./database/
COPY scripts/ ./scripts/

ENV PYTHONUNBUFFERED=1
ENV PORT=8000

EXPOSE 8000

# Run FastAPI backend via Uvicorn on dynamic cloud PORT
CMD ["sh", "-c", "uvicorn backend.server:app --host 0.0.0.0 --port ${PORT:-8000}"]
