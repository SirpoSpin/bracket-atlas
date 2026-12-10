# Bracket Atlas Python API

Run locally:

```powershell
cd C:\repos\tournament-data
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -e "./api[dev]"
uvicorn app.main:app --app-dir api --reload --port 8000
```

Open `http://localhost:8000/docs`.

The attendance endpoint currently returns deterministic test data.
