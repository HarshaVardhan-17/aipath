"""
Cloud-ready file storage service.
Uses Supabase Storage (via REST API) when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are configured,
and falls back to the local ./uploads directory for local development.
"""
import os
import logging
from typing import Optional
from urllib.parse import quote
import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


def is_supabase_storage_configured() -> bool:
    """Return True when valid Supabase Storage credentials are configured."""
    url = (settings.SUPABASE_URL or "").strip()
    key = (settings.SUPABASE_SERVICE_ROLE_KEY or "").strip()
    if not url or not key:
        return False
    if "your-project" in url or "your_supabase" in key:
        return False
    return url.startswith("https://") or url.startswith("http://")


def _supabase_headers(content_type: Optional[str] = None) -> dict:
    key = (settings.SUPABASE_SERVICE_ROLE_KEY or "").strip()
    headers = {
        "Authorization": f"Bearer {key}",
        "apikey": key,
    }
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def _parse_supabase_uri(stored_path: str):
    # Format: supabase://<bucket>/<object_path>
    without_scheme = stored_path[len("supabase://"):]
    parts = without_scheme.split("/", 1)
    if len(parts) != 2:
        raise ValueError(f"Invalid Supabase storage URI: {stored_path}")
    return parts[0], parts[1]


def upload_file_bytes(object_path: str, content: bytes, content_type: str = "application/octet-stream") -> str:
    """
    Persist file bytes to Supabase Storage if configured, else to local UPLOAD_DIR.
    Returns a storage URI (`supabase://bucket/path` or local file path).
    """
    clean_object_path = object_path.lstrip("/").replace("\\", "/")

    if is_supabase_storage_configured():
        base_url = settings.SUPABASE_URL.strip().rstrip("/")
        bucket = settings.SUPABASE_STORAGE_BUCKET.strip()
        encoded_path = quote(clean_object_path, safe="/")
        endpoint = f"{base_url}/storage/v1/object/{bucket}/{encoded_path}"

        headers = _supabase_headers(content_type)
        headers["x-upsert"] = "true"

        with httpx.Client(timeout=30.0) as client:
            res = client.post(endpoint, headers=headers, content=content)
            if res.status_code not in (200, 201):
                logger.error("Supabase upload failed (%s): %s", res.status_code, res.text[:200])
                raise RuntimeError(f"Cloud storage upload failed with status {res.status_code}")

        return f"supabase://{bucket}/{clean_object_path}"

    # Local filesystem fallback for development
    local_path = os.path.join(settings.UPLOAD_DIR, *clean_object_path.split("/"))
    os.makedirs(os.path.dirname(local_path), exist_ok=True)
    with open(local_path, "wb") as f:
        f.write(content)
    return local_path


def download_file_bytes(stored_path: str) -> bytes:
    """Read file bytes from Supabase Storage or local filesystem."""
    if stored_path.startswith("supabase://"):
        if not is_supabase_storage_configured():
            raise RuntimeError("Supabase Storage URI found, but Supabase credentials are not configured.")
        bucket, object_path = _parse_supabase_uri(stored_path)
        base_url = settings.SUPABASE_URL.strip().rstrip("/")
        encoded_path = quote(object_path, safe="/")
        endpoint = f"{base_url}/storage/v1/object/authenticated/{bucket}/{encoded_path}"

        with httpx.Client(timeout=30.0) as client:
            res = client.get(endpoint, headers=_supabase_headers())
            if res.status_code != 200:
                raise FileNotFoundError(f"Cloud file not found ({res.status_code})")
            return res.content

    if not os.path.exists(stored_path):
        raise FileNotFoundError(f"File not found: {stored_path}")
    with open(stored_path, "rb") as f:
        return f.read()


def delete_file(stored_path: str) -> None:
    """Delete file from Supabase Storage or local filesystem."""
    if not stored_path:
        return
    if stored_path.startswith("supabase://"):
        if not is_supabase_storage_configured():
            return
        try:
            bucket, object_path = _parse_supabase_uri(stored_path)
            base_url = settings.SUPABASE_URL.strip().rstrip("/")
            endpoint = f"{base_url}/storage/v1/object/{bucket}"
            with httpx.Client(timeout=15.0) as client:
                client.request("DELETE", endpoint, headers=_supabase_headers("application/json"), json={"prefixes": [object_path]})
        except Exception as exc:
            logger.warning("Failed to delete Supabase Storage object: %s", exc)
        return

    if os.path.exists(stored_path):
        try:
            os.remove(stored_path)
        except OSError:
            pass
