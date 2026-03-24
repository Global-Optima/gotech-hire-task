from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.infrastructure.database.config import settings
from src.api.auth import router as auth_router
from src.api.chat import router as chat_router
from src.api.user import router as user_router
from src.websocket import ws_manager


@asynccontextmanager
async def lifespan(app: FastAPI):

    print(f"Starting {settings.APP_NAME}")
    yield
 
    print(f"Shutting down {settings.APP_NAME}")



app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL or "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router, prefix="/api")
app.include_router(chat_router, prefix="/api")
app.include_router(user_router, prefix="/api")


app.mount("/", ws_manager.get_asgi_app())


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import granian
    granian.Granian(
        "main:app",
        address=settings.HOST or "0.0.0.0",
        port=settings.PORT or 3000,
        interface="asgi",
        workers=1,
    ).serve()
