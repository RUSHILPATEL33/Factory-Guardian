
from pathlib import Path
import logging

import joblib
import numpy as np
import pandas as pd

from pydantic import BaseModel, Field
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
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


# --------------------------------------------------
# 4. FastAPI Application
# --------------------------------------------------

app = FastAPI(
    title="Factory Guardian API",
    description="Intelligent Predictive Maintenance System",
    version="1.0.0"
)


# --------------------------------------------------
# 5. CORS Configuration
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://factory-guardian-frontend.vercel.app"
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

    return {
        "predicted_rul": round(float(prediction), 2),
        "unit": "cycles",
        "health_status": health_status,
        "recommendation": recommendation,
        "status": "success"
    }
