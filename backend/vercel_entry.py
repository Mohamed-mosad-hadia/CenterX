"""Expose the API when Vercel builds the backend directory as its service root."""
from importlib.machinery import ModuleSpec
from importlib.util import module_from_spec
from pathlib import Path
import sys

# The service root contains the package contents, so recreate its package path.
if "backend" not in sys.modules:
    spec = ModuleSpec("backend", loader=None, is_package=True)
    spec.submodule_search_locations = [str(Path(__file__).resolve().parent)]
    sys.modules["backend"] = module_from_spec(spec)

from backend.main import app
