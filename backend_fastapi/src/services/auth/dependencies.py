"""Authentication dependencies for FastAPI."""
from typing import Optional, Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from src.services.auth.schemas import TokenPayload
from src.services.auth.service import AuthService

security = HTTPBearer()


async def get_auth_service() -> AuthService:
    """Dependency factory for AuthService."""
    return AuthService()


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)]
) -> TokenPayload:
    """Get current user from JWT token."""
    token = credentials.credentials
    payload = auth_service.verify_token(token)
    
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return payload


async def get_optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)]
) -> Optional[TokenPayload]:
    """Get current user if token is valid, otherwise None."""
    try:
        return await get_current_user(credentials, auth_service)
    except HTTPException:
        return None
