# Factory Guardian
### Intelligent Predictive Maintenance System

**Detect. Predict. Prevent.**

Factory Guardian is a machine learning-powered predictive maintenance system that estimates the Remaining Useful Life (RUL) of turbofan engines using sensor readings and operational data.

The project combines a trained regression model, FastAPI backend, and React dashboard to help visualize engine health and estimate potential maintenance needs.

---

## Live Demo

- **Frontend Dashboard:** https://factory-guardian-frontend.vercel.app
- **Backend API:** https://factory-guardian-yhb7-rho.vercel.app
- **API Documentation (Swagger):** https://factory-guardian-yhb7-rho.vercel.app/docs
- **API Health Check:** https://factory-guardian-yhb7-rho.vercel.app/health

## Overview

Unexpected equipment failures can lead to operational disruptions and expensive maintenance.

Factory Guardian uses historical engine sensor data to estimate how many operating cycles an engine may have remaining before reaching its end of useful life.

The system provides:
- Remaining Useful Life (RUL) predictions.
- Engine health classification.
- Maintenance recommendations.
- Interactive dashboard with visual analytics.
- Prediction history stored locally in the browser.
- Dark and light themes.

## Dashboard Preview

![Factory Guardian Dashboard](screenshots/dashboard.png)

## Tech Stack

| Category | Technologies |
|---|---|
| Programming Language | Python, JavaScript |
| Machine Learning | Scikit-learn, Pandas, NumPy |
| ML Model | Gradient Boosting Regressor |
| Backend | FastAPI |
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Visualization | Recharts |
| API Communication | Axios |
| Model Persistence | Joblib |
| Dataset | NASA C-MAPSS FD001 |

## Machine Learning

### Dataset

This project uses the NASA C-MAPSS (Commercial Modular Aero-Propulsion System Simulation) dataset, specifically the FD001 subset.

The dataset contains simulated turbofan engine degradation data, including:
- Engine operational cycles.
- Operational settings.
- 21 sensor measurements.
- Remaining Useful Life (RUL) information.

### Model Development Workflow

1. Data loading and exploration.
2. Data preprocessing.
3. Sensor analysis and constant feature identification.
4. RUL target generation.
5. RUL capping at 125 cycles.
6. Group-based train-test splitting.
7. Model training.
8. Hyperparameter evaluation.
9. Model evaluation.
10. Model serialization using Joblib.

### Model Performance

The final model is a `GradientBoostingRegressor`.

| Metric | Score |
|---|---:|
| MAE | 11.71 |
| MSE | 259.42 |
| RMSE | 16.11 |
| R² Score | 0.8385 |

*Metrics are evaluated on the official FD001 test set using capped RUL targets.*

## Engine Health Classification

The predicted RUL is used to classify engine health:

| Health Status | Remaining Useful Life |
|---|---|
| Healthy | More than 75 cycles |
| Warning | 31–75 cycles |
| Critical | 0–30 cycles |

The system also provides maintenance recommendations based on the predicted health status.

## Project Structure

```text
Factory-Guardian/
│
├── backend/
│   └── main.py
│
├── data/
│   ├── train_FD001.txt
│   ├── test_FD001.txt
│   └── RUL_FD001.txt
│
├── frontend/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── models/
│   ├── factory_guardian_model.pkl
│   ├── factory_guardian_features.pkl
│   └── factory_guardian_metrics.pkl
│
├── requirements.txt
├── sample_input.py
└── .gitignore
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/RUSHILPATEL33/Factory-Guardian.git
cd Factory-Guardian
```

### 2. Set up the Python environment

```bash
python -m venv venv
```

Activate the environment:

**Windows PowerShell**

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Start the FastAPI backend

From the project root:

```bash
uvicorn backend.main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite, usually:

`http://localhost:5173`

Make sure the backend is running before testing predictions.

## API Endpoint

### POST `/predict`

Accepts engine operational settings and sensor readings to estimate Remaining Useful Life.

The request contains:
- Engine cycle.
- Three operational settings.
- Twenty-one sensor measurements.

Example response:

```json
{
  "predicted_rul": 124.42,
  "unit": "cycles",
  "health_status": "Healthy",
  "recommendation": "Engine is operating normally. Continue regular monitoring.",
  "status": "success"
}
```

## Important Notes

- The model is trained on simulated NASA C-MAPSS data.
- RUL predictions are estimates, not guaranteed real-world failure predictions.
- Health classification thresholds are defined by the backend.
- Prediction history is stored in browser local storage, not a server-side database.
- Dashboard analytics include sample data where live historical analytics are unavailable.

## Future Improvements

- Real-time engine monitoring integration.
- Historical prediction analytics.
- Advanced model experimentation.
- Cloud deployment.
- Persistent database-backed prediction history.

## Author

**Rushil Patel**

B.Tech Computer Science and Engineering (Artificial Intelligence)

GitHub: [@RUSHILPATEL33](https://github.com/RUSHILPATEL33)

---

⭐ If you find this project interesting, consider giving it a star!

**Factory Guardian — Detect. Predict. Prevent.**