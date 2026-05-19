# """
# VascuDetect AI — FastAPI Backend (stateless, no database)
# """
# import threading
# from contextlib import asynccontextmanager
# from fastapi import FastAPI
# from fastapi.middleware.cors import CORSMiddleware
# from routes import auth, mri, diet, reports, training, uploads


# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     # Auto-train from any images already in backend/data/ — runs in background
#     # so the server starts instantly; model is ready within ~1-2 min.
#     def _bg():
#        try:
#             from models.cnn_model import CENTROID_PATH
#             import os

#             if not os.path.exists(CENTROID_PATH):
#                 training.auto_train_from_disk()
#             else:
#                 print("[AutoTrain] Existing trained centroids found. Skipping retraining.")
#         except Exception as exc:
#             print(f"[AutoTrain] Error: {exc}")

#     threading.Thread(target=_bg, daemon=True).start()
#     yield


# app = FastAPI(
#     title="VascuDetect AI API",
#     description="Vascular Dementia Prediction and Progression System",
#     version="1.0.0",
#     lifespan=lifespan,
# )

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# app.include_router(auth.router)
# app.include_router(mri.router)
# app.include_router(diet.router)
# app.include_router(reports.router)
# app.include_router(training.router)
# app.include_router(uploads.router)


# @app.get("/")
# def root():
#     return {"name": "VascuDetect AI API", "version": "1.0.0", "status": "running", "docs": "/docs"}


# @app.get("/health")
# def health():
#     return {"status": "healthy"}


# if __name__ == "__main__":
#     import uvicorn
#     uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
"""
VascuDetect AI — FastAPI Backend (stateless, no database)
"""
import threading
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import auth, mri, diet, reports, training, uploads



    # Auto-train from any images already in backend/data/ — runs in background
    # so the server starts instantly; model is ready within ~1-2 min.
@asynccontextmanager
async def lifespan(app: FastAPI):
    def _bg():
        try:
            from models.cnn_model import MODEL_PATH
            import os

            if not os.path.exists(MODEL_PATH):
                training.auto_train_from_disk()
            else:
                print("[AutoTrain] Existing trained CNN model found. Skipping retraining.")
        except Exception as exc:
            print(f"[AutoTrain] Error: {exc}")

    threading.Thread(target=_bg, daemon=True).start()
    yield


app = FastAPI(
    title="VascuDetect AI API",
    description="Vascular Dementia Prediction and Progression System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(mri.router)
app.include_router(diet.router)
app.include_router(reports.router)
app.include_router(training.router)
app.include_router(uploads.router)


@app.get("/")
def root():
    return {"name": "VascuDetect AI API", "version": "1.0.0", "status": "running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
