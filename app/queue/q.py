from redis import Redis
from rq import Queue
from ..config import get_settings

redis_connection = Redis.from_url(
    get_settings().redis_url,
    socket_connect_timeout=5,
    socket_timeout=5,
)

q = Queue(connection=redis_connection)
