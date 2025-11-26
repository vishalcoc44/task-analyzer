from datetime import date
import math

def calculate_priority_score(task_data, all_tasks_map, config=None):
    """
    Calculate score for a task dictionary or object.
    task_data: dict or Task object
    all_tasks_map: dict mapping ID to task data (for dependency lookup)
    """
    # Default weights
    weights = {
        'urgency': 20,
        'importance': 15,
        'effort': 10,
        'dependency': 25
    }
    if config:
        weights.update(config)

    score = 0
    
    # Normalize data access
    def get_val(obj, key, default=None):
        if isinstance(obj, dict):
            return obj.get(key, default)
        return getattr(obj, key, default)

    # Urgency
    due_date_str = get_val(task_data, 'due_date')
    if due_date_str:
        if isinstance(due_date_str, str):
            due_date = date.fromisoformat(due_date_str)
        else:
            due_date = due_date_str
            
        days_until = (due_date - date.today()).days
        if days_until < 0:
            score += weights['urgency'] * 1.5 # Overdue penalty/boost
        elif days_until == 0:
            score += weights['urgency'] * 2 # Due today
        else:
            # Decay score as due date is further
            score += weights['urgency'] * (1 / math.log(days_until + 2)) # +2 to avoid log(1)=0 or log(0)
    
    # Importance (1-10)
    importance = get_val(task_data, 'importance', 5)
    score += importance * (weights['importance'] / 10)
    
    # Effort (Lower is better for "quick wins")
    effort = get_val(task_data, 'estimated_hours', 0)
    if effort > 0:
        # Inverse relationship: less effort = higher score
        score += weights['effort'] * (1 / (effort + 1))
        
    # Dependencies
    # We need to know how many tasks depend on THIS task.
    # The input `task_data` has `dependencies` (list of IDs it depends ON).
    # We need to find tasks that have `task_data['id']` in THEIR dependencies.
    task_id = get_val(task_data, 'id')
    blocking_count = 0
    if task_id is not None:
        for other_id, other_task in all_tasks_map.items():
            other_deps = get_val(other_task, 'dependencies', [])
            # Handle if dependencies is a list of objects or IDs
            if other_deps:
                # If it's a ManyToMany manager (Django)
                if hasattr(other_deps, 'all'):
                    if other_deps.filter(id=task_id).exists():
                        blocking_count += 1
                elif isinstance(other_deps, list):
                    if task_id in other_deps:
                        blocking_count += 1
                        
    score += blocking_count * weights['dependency']
    
    return round(score, 2)

def detect_cycles(tasks_data):
    """
    Detect circular dependencies.
    tasks_data: list of dicts or objects
    """
    graph = {}
    for t in tasks_data:
        t_id = t.get('id') if isinstance(t, dict) else t.id
        deps = t.get('dependencies', []) if isinstance(t, dict) else [d.id for d in t.dependencies.all()]
        graph[t_id] = deps
        
    visited = set()
    path = set()
    cycles = []
    
    def visit(node_id):
        if node_id in path:
            return True
        if node_id in visited:
            return False
        
        visited.add(node_id)
        path.add(node_id)
        
        for neighbor in graph.get(node_id, []):
            if visit(neighbor):
                cycles.append(node_id) # Part of cycle
                return True
        
        path.remove(node_id)
        return False

    for t_id in graph:
        visit(t_id)
        
    return list(set(cycles))
