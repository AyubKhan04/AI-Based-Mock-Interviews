"""Small in-memory limits that keep a public launch inside the free tiers.

- Request limits per visitor (by IP) on the endpoints that create accounts, start sessions or call the AI,
  so one person or a bot cannot use up the shared Gemini and email quotas.
- Daily budgets for Gemini calls and emails. When a budget runs out, the app quietly falls back
  to the rule-based scoring and the open question bank, so everyone can keep practising.

Counters live in memory: the free Render plan runs one instance, and a restart only resets them early,
which is fine for limits that are set below the real quotas."""
import os
import threading
import time
from collections import defaultdict, deque
from contextvars import ContextVar
from datetime import datetime, timezone

# The visitor making the current request, set by the middleware, so AI calls can be shared out fairly.
current_visitor: ContextVar[str] = ContextVar("current_visitor", default="")


def _int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, default))
    except ValueError:
        return default


ENABLED = os.getenv("RATE_LIMITS", "on").strip().lower() not in ("off", "0", "false", "no")

# (method, path prefix, path suffix) -> (max requests, window in seconds, friendly name)
# Sign-in endpoints count per network address. The rest count per signed-in user, so a whole classroom
# on one college Wi-Fi does not share a single allowance. Limits are generous for real practice.
RULES = [
    ("POST", "/auth/guest", "", 30, 3600, "guest sessions"),
    ("POST", "/auth/signup", "", 20, 3600, "sign-ups"),
    ("POST", "/auth/login", "", 30, 900, "log-in attempts"),
    ("POST", "/auth/upgrade", "", 10, 3600, "sign-ups"),
    ("POST", "/practice", "", 40, 3600, "new practice sessions"),
    ("POST", "/interviews", "", 15, 3600, "new interviews"),
    ("POST", "/interviews/", "/answer", 300, 3600, "answers"),
    ("PUT", "/me/resume", "", 15, 3600, "resume uploads"),
    ("POST", "/interviews/", "/email", 15, 3600, "emails"),
    ("POST", "/feedback", "", 8, 3600, "feedback messages"),
]

_lock = threading.Lock()
_hits: dict[tuple, deque] = defaultdict(deque)


def client_ip(request) -> str:
    """The visitor's address. Render sits behind Cloudflare, which sets CF-Connecting-IP and cannot be faked
    by the visitor; otherwise use the first address in X-Forwarded-For."""
    cf = request.headers.get("cf-connecting-ip", "").strip()
    if cf:
        return cf
    fwd = request.headers.get("x-forwarded-for", "")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def visitor(request) -> str:
    """The signed-in user (read from the token without a database call), else the network address."""
    auth = request.headers.get("authorization", "")
    if auth.startswith("Bearer "):
        try:
            import jwt
            from .config import JWT_SECRET
            return "u:" + str(jwt.decode(auth[7:], JWT_SECRET, algorithms=["HS256"])["sub"])
        except Exception:
            pass
    return "ip:" + client_ip(request)


def _rule(method: str, path: str):
    for m, prefix, suffix, *rest in RULES:
        if method != m:
            continue
        if suffix:
            if path.startswith(prefix) and path.endswith(suffix):
                return (prefix + "*" + suffix, *rest)
        elif path == prefix:
            return (prefix, *rest)
    return None


def check(request) -> str | None:
    """Return a friendly message if this request is over its limit, else None (and count it)."""
    if not ENABLED:
        return None
    rule = _rule(request.method, request.url.path)
    if not rule:
        return None
    name, limit, window, label = rule
    key = (name, "ip:" + client_ip(request) if name.startswith("/auth") else visitor(request))
    t = time.time()
    with _lock:
        q = _hits[key]
        while q and q[0] <= t - window:
            q.popleft()
        if len(q) >= limit:
            wait = int(q[0] + window - t) // 60 + 1
            return f"Too many {label} from your connection. Please try again in about {wait} minute{'s' if wait != 1 else ''}."
        q.append(t)
        if len(_hits) > 50000:  # keep memory small on the free plan
            for k in [k for k, v in _hits.items() if not v][:25000]:
                _hits.pop(k, None)
    return None


class Budget:
    """A per-minute and per-day allowance, reset at midnight UTC (when Google resets its free quota)."""

    def __init__(self, per_day: int, per_minute: int = 0, per_visitor_day: int = 0):
        self.per_day, self.per_minute, self.per_visitor_day = per_day, per_minute, per_visitor_day
        self._day, self._used = "", 0
        self._by_visitor: dict[str, int] = defaultdict(int)
        self._recent: deque = deque()
        self._lock = threading.Lock()

    def take(self) -> bool:
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        t = time.time()
        with self._lock:
            if today != self._day:
                self._day, self._used = today, 0
                self._by_visitor.clear()
            visitor = current_visitor.get()
            if self.per_visitor_day and visitor and self._by_visitor[visitor] >= self.per_visitor_day:
                return False
            while self._recent and self._recent[0] <= t - 60:
                self._recent.popleft()
            if self.per_day and self._used >= self.per_day:
                return False
            if self.per_minute and len(self._recent) >= self.per_minute:
                return False
            self._used += 1
            self._recent.append(t)
            if visitor:
                self._by_visitor[visitor] += 1
            return True

    def status(self) -> dict:
        with self._lock:
            today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            used = self._used if today == self._day else 0
        return {"used_today": used, "per_day": self.per_day}


# Gemini's free tier allows a limited number of requests per minute and per day (see Google AI Studio for
# your key's exact numbers). Stay a little under them; set AI_PER_DAY / AI_PER_MINUTE to match your key.
# One visitor gets at most AI_PER_VISITOR_DAY AI calls a day, so a single heavy user cannot use up everyone's share.
ai_budget = Budget(per_day=_int("AI_PER_DAY", 200), per_minute=_int("AI_PER_MINUTE", 8),
                   per_visitor_day=_int("AI_PER_VISITOR_DAY", 40))
# Brevo's free plan sends 300 emails a day. Keep a margin for the interview reminders.
email_budget = Budget(per_day=_int("EMAIL_PER_DAY", 250))
