import inspect

from app.queue.workers import _process_file, process_file


def test_rq_entry_point_is_synchronous():
    assert not inspect.iscoroutinefunction(process_file)
    assert inspect.iscoroutinefunction(_process_file)
