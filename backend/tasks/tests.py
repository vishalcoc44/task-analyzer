from django.test import TestCase
from task_analyzer.scoring import calculate_priority_score, detect_cycles
from datetime import date, timedelta

class ScoringTests(TestCase):
    def test_basic_scoring(self):
        task = {
            'id': 1,
            'title': 'Test Task',
            'due_date': (date.today() + timedelta(days=5)).isoformat(),
            'estimated_hours': 5,
            'importance': 8,
            'dependencies': []
        }
        score = calculate_priority_score(task, {1: task})
        self.assertTrue(score > 0)

    def test_overdue_task_score_boost(self):
        task_normal = {
            'id': 1,
            'due_date': (date.today() + timedelta(days=5)).isoformat(),
            'importance': 5
        }
        task_overdue = {
            'id': 2,
            'due_date': (date.today() - timedelta(days=1)).isoformat(),
            'importance': 5
        }
        score_normal = calculate_priority_score(task_normal, {})
        score_overdue = calculate_priority_score(task_overdue, {})
        self.assertTrue(score_overdue > score_normal)

    def test_circular_dependency(self):
        tasks = [
            {'id': 1, 'dependencies': [2]},
            {'id': 2, 'dependencies': [1]},
            {'id': 3, 'dependencies': []}
        ]
        cycles = detect_cycles(tasks)
        self.assertIn(1, cycles)
        self.assertIn(2, cycles)
        self.assertNotIn(3, cycles)
