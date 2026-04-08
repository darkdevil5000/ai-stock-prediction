# Backend API for AI Stock Prediction

This backend exposes two endpoints for the frontend:

- `GET /api/summary?ticker=SYMBOL`
- `GET /api/prediction?ticker=SYMBOL`

## Install

From `d:\codezzz\aistockpred\backend`:

```powershell
python -m pip install -r requirements.txt
```

## Run

```powershell
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Notes

- The frontend is configured to proxy `/api` to `http://localhost:8000`.
- If you run the backend on a different port, update `frontend/vite.config.ts` accordingly.
