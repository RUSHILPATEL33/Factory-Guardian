
from pathlib import Path
import logging
import os
import json
import csv
import io
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from typing import List

import joblib
import numpy as np
import pandas as pd

from pydantic import BaseModel, Field
from fastapi import FastAPI, Request as FastAPIRequest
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
# 3. Supabase Configuration
# --------------------------------------------------

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

SUPABASE_TABLE_URL = f"{SUPABASE_URL}/rest/v1/predictions"


def supabase_request(method: str, params=None, payload=None):
    if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
        raise RuntimeError("Supabase environment variables are not configured.")

    url = SUPABASE_TABLE_URL

    if params:
        url += "?" + urlencode(params)

    headers = {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }

    body = None

    if payload is not None:
        body = json.dumps(payload).encode("utf-8")

    request = Request(
        url,
        data=body,
        headers=headers,
        method=method
    )

    try:
        with urlopen(request, timeout=20) as response:
            response_body = response.read().decode("utf-8")
            return json.loads(response_body) if response_body else []

    except HTTPError as exc:
        error_body = exc.read().decode("utf-8", errors="replace")
        logger.error(
            "Supabase request failed. HTTP status: %s. Response: %s",
            exc.code,
            error_body
        )
        raise RuntimeError("Supabase database request failed.") from exc

    except URLError as exc:
        logger.error("Supabase connection failed: %s", exc.reason)
        raise RuntimeError("Could not connect to Supabase.") from exc


def save_prediction(input_data: dict, result: dict):
    rows = supabase_request(
        method="POST",
        payload={
            "input_json": input_data,
            "result_json": result,
        }
    )

    if not rows:
        raise RuntimeError("Supabase did not return the saved prediction.")

    return rows[0]["id"]


# --------------------------------------------------
# 4. Input Validation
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
# 5. FastAPI Application
# --------------------------------------------------

app = FastAPI(
    title="Factory Guardian API",
    description="Intelligent Predictive Maintenance System",
    version="1.0.0"
)


# --------------------------------------------------
# 6. CORS Configuration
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
# 7. Startup Event
# --------------------------------------------------

@app.on_event("startup")
async def startup_event():
    if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
        logger.error("Supabase environment variables are missing.")
    else:
        logger.info("Supabase configuration detected.")

    logger.info("Factory Guardian API started successfully")
    logger.info("ML model is ready for predictions")


# --------------------------------------------------
# 8. Global Exception Handler
# --------------------------------------------------

@app.exception_handler(Exception)
async def global_exception_handler(
    request: FastAPIRequest,
    exc: Exception
):

    logger.exception("Unexpected error occurred")

    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "An unexpected internal server error occurred."
        }
    )


# --------------------------------------------------
# 9. Home Route
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to Factory Guardian API",
        "status": "running"
    }


# --------------------------------------------------
# 10. Health Check Route
# --------------------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "model_loaded": True
    }


# --------------------------------------------------
# 11. RUL Prediction Route
# --------------------------------------------------

@app.post("/predict")
def predict_rul(data: EngineData):

    logger.info("Received engine prediction request")

    input_data = pd.DataFrame([data.model_dump()])
    input_data = input_data[features]

    prediction = model.predict(input_data)[0]
    prediction = np.clip(prediction, 0, 125)

    logger.info(f"Predicted RUL: {prediction:.2f} cycles")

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


# --------------------------------------------------
# 12. Single Prediction Helper
# --------------------------------------------------

def predict_one(data: EngineData):

    input_data = pd.DataFrame([data.model_dump()])
    input_data = input_data[features]

    prediction = np.clip(model.predict(input_data)[0], 0, 125)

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

    return {
        "predicted_rul": round(float(prediction), 2),
        "unit": "cycles",
        "health_status": health_status,
        "recommendation": recommendation,
        "status": "success",
    }


# --------------------------------------------------
# 13. Batch Prediction Route
# --------------------------------------------------

@app.post("/predictions/batch")
def predict_batch(batch: BatchEngineData):

    results = []

    for index, item in enumerate(batch.items, start=1):

        result = predict_one(item)

        prediction_id = save_prediction(
            item.model_dump(),
            result
        )

        results.append({
            "row": index,
            "id": prediction_id,
            "input": item.model_dump(),
            "result": result,
        })

    return {
        "status": "success",
        "count": len(results),
        "predictions": results
    }


# --------------------------------------------------
# 14. Get Prediction History
# --------------------------------------------------

@app.get("/predictions")
def get_predictions(limit: int = 100):

    limit = max(1, min(limit, 500))

    rows = supabase_request(
        method="GET",
        params={
            "select": "id,created_at,input_json,result_json",
            "order": "created_at.desc,id.desc",
            "limit": limit,
        }
    )

    return {
        "status": "success",
        "predictions": [
            {
                "id": row["id"],
                "createdAt": row["created_at"],
                "input": row["input_json"],
                "result": row["result_json"],
            }
            for row in rows
        ],
    }


# --------------------------------------------------
# 15. Delete Individual Prediction
# --------------------------------------------------

@app.delete("/predictions/{prediction_id}")
def delete_prediction(prediction_id: int):

    rows = supabase_request(
        method="DELETE",
        params={
            "id": f"eq.{prediction_id}",
            "select": "id",
        }
    )

    if not rows:
        return JSONResponse(
            status_code=404,
            content={
                "status": "error",
                "message": "Prediction not found."
            }
        )

    return {
        "status": "success",
        "deleted": prediction_id
    }


# --------------------------------------------------
# 16. Clear All Prediction History
# --------------------------------------------------

@app.delete("/predictions")
def clear_predictions():

    supabase_request(
        method="DELETE",
        params={
            "id": "not.is.null",
            "select": "id",
        }
    )

    return {
        "status": "success",
        "deleted": "all"
    }


# --------------------------------------------------
# 17. Export Prediction History as CSV
# --------------------------------------------------

@app.get("/predictions/export")
def export_predictions():

    rows = supabase_request(
        method="GET",
        params={
            "select": "id,created_at,input_json,result_json",
            "order": "created_at.desc,id.desc",
        }
    )

    fieldnames = [
        "id",
        "createdAt",
        "cycle",
        "predicted_rul",
        "unit",
        "health_status",
        "recommendation"
    ]

    buffer = io.StringIO()

    writer = csv.DictWriter(
        buffer,
        fieldnames=fieldnames
    )

    writer.writeheader()

    for row in rows:

        input_data = row["input_json"]
        result = row["result_json"]

        writer.writerow({
            "id": row["id"],
            "createdAt": row["created_at"],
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
        headers={
            "Content-Disposition":
            "attachment; filename=factory-guardian-predictions.csv"
        },
    )
