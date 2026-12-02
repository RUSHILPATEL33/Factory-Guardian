
from pathlib import Path
import logging
import sqlite3
import json
from datetime import datetime, timezone
from typing import List

import joblib
import numpy as np
import pandas as pd

from pydantic import BaseModel, Field
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware


# --------------------------------------------------
# 1. Logging Configuration
# --------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger(__name__)


# --------------------------------------------------
# 2. Load ML Model and Features
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "models"

model = joblib.load(MODEL_DIR / "factory_guardian_model.pkl")
features = joblib.load(MODEL_DIR / "factory_guardian_features.pkl")

logger.info("ML model loaded successfully")


# --------------------------------------------------
# 3. Input Validation
# --------------------------------------------------

class EngineData(BaseModel):

    cycle: int = Field(gt=0, description="Engine operating cycle")

    op_setting_1: float
    op_setting_2: float
    op_setting_3: float

    sensor_1: float = Field(gt=0, allow_inf_nan=False)
    sensor_2: float = Field(gt=0, allow_inf_nan=False)
    sensor_3: float = Field(gt=0, allow_inf_nan=False)
    sensor_4: float = Field(gt=0, allow_inf_nan=False)
    sensor_5: float = Field(gt=0, allow_inf_nan=False)
    sensor_6: float = Field(gt=0, allow_inf_nan=False)
    sensor_7: float = Field(gt=0, allow_inf_nan=False)
    sensor_8: float = Field(gt=0, allow_inf_nan=False)
    sensor_9: float = Field(gt=0, allow_inf_nan=False)
    sensor_10: float = Field(gt=0, allow_inf_nan=False)
    sensor_11: float = Field(gt=0, allow_inf_nan=False)
    sensor_12: float = Field(gt=0, allow_inf_nan=False)
    sensor_13: float = Field(gt=0, allow_inf_nan=False)
    sensor_14: float = Field(gt=0, allow_inf_nan=False)
    sensor_15: float = Field(gt=0, allow_inf_nan=False)
    sensor_16: float = Field(gt=0, allow_inf_nan=False)
    sensor_17: float = Field(gt=0, allow_inf_nan=False)
    sensor_18: float = Field(gt=0, allow_inf_nan=False)
    sensor_19: float = Field(gt=0, allow_inf_nan=False)
    sensor_20: float = Field(gt=0, allow_inf_nan=False)
    sensor_21: float = Field(gt=0, allow_inf_nan=False)


class BatchEngineData(BaseModel):
    items: List[EngineData] = Field(min_length=1, max_length=500)


# --------------------------------------------------
# 4. FastAPI Application
# --------------------------------------------------

app = FastAPI(
    title="Factory Guardian API",
    description="Intelligent Predictive Maintenance System",
    version="1.0.0"
)


DB_PATH = BASE_DIR / "data" / "prediction_history.db"


def init_history_database():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                input_json TEXT NOT NULL,
                result_json TEXT NOT NULL
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON predictions(created_at DESC)"
        )


init_history_database()


def save_prediction(input_data: dict, result: dict):
    with sqlite3.connect(DB_PATH) as connection:
        cursor = connection.execute(
            "INSERT INTO predictions (created_at, input_json, result_json) VALUES (?, ?, ?)",
            (
                datetime.now(timezone.utc).isoformat(),
                json.dumps(input_data),
                json.dumps(result),
            ),
        )
        prediction_id = cursor.lastrowid
    return prediction_id


# --------------------------------------------------
# 5. CORS Configuration
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://factory-guardian-frontend.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# 6. Startup Event
# --------------------------------------------------

@app.on_event("startup")
async def startup_event():
    init_history_database()
    logger.info("Factory Guardian API started successfully")
    logger.info("ML model is ready for predictions")


# --------------------------------------------------
# 7. Global Exception Handler
# --------------------------------------------------

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):

    logger.exception("Unexpected error occurred")

    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "An unexpected internal server error occurred."
        }
    )


# --------------------------------------------------
# 8. Home Route
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to Factory Guardian API",
        "status": "running"
    }


# --------------------------------------------------
# 9. Health Check Route
# --------------------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "model_loaded": True
    }


# --------------------------------------------------
# 10. RUL Prediction Route
# --------------------------------------------------

@app.post("/predict")
def predict_rul(data: EngineData):

    logger.info("Received engine prediction request")

    input_data = pd.DataFrame([data.model_dump()])
    input_data = input_data[features]

    prediction = model.predict(input_data)[0]
    prediction = np.clip(prediction, 0, 125)

    logger.info(f"Predicted RUL: {prediction:.2f} cycles")

    # Engine Health Classification

    if prediction > 75:

        health_status = "Healthy"

        recommendation = (
            "Engine is operating normally. "
            "Continue regular monitoring."
        )

    elif prediction > 30:

        health_status = "Warning"

        recommendation = (
            "Engine degradation detected. "
            "Schedule maintenance inspection."
        )

    else:

        health_status = "Critical"

        recommendation = (
            "Engine is nearing end of useful life. "
            "Immediate maintenance recommended."
        )

    logger.info(f"Engine health status: {health_status}")

    result = {
        "predicted_rul": round(float(prediction), 2),
        "unit": "cycles",
        "health_status": health_status,
        "recommendation": recommendation,
        "status": "success"
    }
    prediction_id = save_prediction(data.model_dump(), result)
    result["id"] = prediction_id
    return result


def predict_one(data: EngineData):
    input_data = pd.DataFrame([data.model_dump()])
    input_data = input_data[features]
    prediction = np.clip(model.predict(input_data)[0], 0, 125)

    if prediction > 75:
        health_status = "Healthy"
        recommendation = "Engine is operating normally. Continue regular monitoring."
    elif prediction > 30:
        health_status = "Warning"
        recommendation = "Engine degradation detected. Schedule maintenance inspection."
    else:
        health_status = "Critical"
        recommendation = "Engine is nearing end of useful life. Immediate maintenance recommended."

    return {
        "predicted_rul": round(float(prediction), 2),
        "unit": "cycles",
        "health_status": health_status,
        "recommendation": recommendation,
        "status": "success",
    }


@app.post("/predictions/batch")
def predict_batch(batch: BatchEngineData):
    results = []
    for index, item in enumerate(batch.items, start=1):
        result = predict_one(item)
        prediction_id = save_prediction(item.model_dump(), result)
        results.append({
            "row": index,
            "id": prediction_id,
            "input": item.model_dump(),
            "result": result,
        })
    return {"status": "success", "count": len(results), "predictions": results}


@app.get("/predictions")
def get_predictions(limit: int = 100):
    limit = max(1, min(limit, 500))
    with sqlite3.connect(DB_PATH) as connection:
        rows = connection.execute(
            "SELECT id, created_at, input_json, result_json FROM predictions ORDER BY created_at DESC, id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return {
        "status": "success",
        "predictions": [
            {
                "id": row[0],
                "createdAt": row[1],
                "input": json.loads(row[2]),
                "result": json.loads(row[3]),
            }
            for row in rows
        ],
    }


@app.delete("/predictions/{prediction_id}")
def delete_prediction(prediction_id: int):
    with sqlite3.connect(DB_PATH) as connection:
        cursor = connection.execute("DELETE FROM predictions WHERE id = ?", (prediction_id,))
    if cursor.rowcount == 0:
        return JSONResponse(status_code=404, content={"status": "error", "message": "Prediction not found."})
    return {"status": "success", "deleted": prediction_id}


@app.delete("/predictions")
def clear_predictions():
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("DELETE FROM predictions")
    return {"status": "success", "deleted": "all"}


@app.get("/predictions/export")
def export_predictions():
    with sqlite3.connect(DB_PATH) as connection:
        rows = connection.execute(
            "SELECT id, created_at, input_json, result_json FROM predictions ORDER BY created_at DESC, id DESC"
        ).fetchall()

    fieldnames = ["id", "createdAt", "cycle", "predicted_rul", "unit", "health_status", "recommendation"]
    import csv
    import io

    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=fieldnames)
    writer.writeheader()
    for row in rows:
        input_data = json.loads(row[2])
        result = json.loads(row[3])
        writer.writerow({
            "id": row[0],
            "createdAt": row[1],
            "cycle": input_data.get("cycle"),
            "predicted_rul": result.get("predicted_rul"),
            "unit": result.get("unit"),
            "health_status": result.get("health_status"),
            "recommendation": result.get("recommendation"),
        })
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=factory-guardian-predictions.csv"},
    )
