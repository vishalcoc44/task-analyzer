from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import Task
from .serializers import TaskSerializer
from task_analyzer.scoring import calculate_priority_score, detect_cycles
import json

@api_view(['POST'])
def analyze_tasks(request):
    """
    Accepts a list of tasks, calculates scores, and returns them sorted.
    """
    # Handle new payload format: { "tasks": [...], "strategy": "..." }
    # or old format: [...]
    if isinstance(request.data, dict):
        tasks_data = request.data.get('tasks', [])
        strategy = request.data.get('strategy', 'smart')
    else:
        tasks_data = request.data
        strategy = 'smart'

    if not isinstance(tasks_data, list):
        return Response({"error": "Expected a list of tasks"}, status=400)
    
    # Strategy Configs
    strategies = {
        'smart': {'urgency': 20, 'importance': 15, 'effort': 10, 'dependency': 25},
        'deadline': {'urgency': 90, 'importance': 5, 'effort': 5, 'dependency': 0},
        'impact': {'urgency': 10, 'importance': 80, 'effort': 10, 'dependency': 0},
        'fast': {'urgency': 10, 'importance': 10, 'effort': 80, 'dependency': 0},
    }
    config = strategies.get(strategy, strategies['smart'])

    # Create a map for easy lookup
    # Assign temporary IDs if missing
    for i, task in enumerate(tasks_data):
        if 'id' not in task:
            task['id'] = f"temp_{i}"
            
    tasks_map = {t['id']: t for t in tasks_data}
    
    # Detect cycles
    cycles = detect_cycles(tasks_data)
    
    results = []
    for task in tasks_data:
        score = calculate_priority_score(task, tasks_map, config=config)
        task['score'] = score
        if task['id'] in cycles:
            task['warning'] = "Circular dependency detected"
        
        # Add reasoning based on strategy
        if strategy == 'deadline':
            task['reason'] = "Prioritized by deadline urgency."
        elif strategy == 'impact':
            task['reason'] = "Prioritized by importance."
        elif strategy == 'fast':
            task['reason'] = "Prioritized by low effort."
        else:
            task['reason'] = "Balanced score based on all factors."

        results.append(task)
        
    # Sort by score desc
    results.sort(key=lambda x: x['score'], reverse=True)
    
    return Response(results)

@api_view(['GET'])
def suggest_tasks(request):
    """
    Returns top 3 tasks from the database.
    """
    tasks = Task.objects.filter(completed=False)
    tasks_map = {t.id: t for t in tasks}

    scored_tasks = []
    for task in tasks:
        score = calculate_priority_score(task, tasks_map)
        scored_tasks.append({
            'task': TaskSerializer(task).data,
            'score': score,
            'reason': f"Score: {score}" # Todo: Add detailed reason
        })

    scored_tasks.sort(key=lambda x: x['score'], reverse=True)

    return Response(scored_tasks[:3])

@api_view(['POST'])
def create_task(request):
    """
    Creates a new task in the database.
    """
    # Validate required fields
    required_fields = ['title', 'due_date', 'estimated_hours', 'importance']
    for field in required_fields:
        if field not in request.data or not request.data[field]:
            return Response(
                {"error": f"Field '{field}' is required and cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

    # Validate estimated_hours is positive
    try:
        hours = int(request.data.get('estimated_hours', 0))
        if hours <= 0 or hours > 1000:  # Reasonable upper limit
            return Response(
                {"error": "Estimated hours must be a positive number between 1 and 1000."},
                status=status.HTTP_400_BAD_REQUEST
            )
    except (ValueError, TypeError):
        return Response(
            {"error": "Estimated hours must be a valid number."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate importance is in valid range
    try:
        importance = int(request.data.get('importance', 0))
        if importance < 1 or importance > 10:
            return Response(
                {"error": "Importance must be between 1 and 10."},
                status=status.HTTP_400_BAD_REQUEST
            )
    except (ValueError, TypeError):
        return Response(
            {"error": "Importance must be a valid number."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate due_date format
    from datetime import datetime
    try:
        due_date_str = request.data.get('due_date')
        if due_date_str:
            datetime.fromisoformat(due_date_str.replace('Z', '+00:00'))
    except (ValueError, TypeError):
        return Response(
            {"error": "Due date must be a valid date in ISO format (YYYY-MM-DD)."},
            status=status.HTTP_400_BAD_REQUEST
        )

    serializer = TaskSerializer(data=request.data)
    if serializer.is_valid():
        task = serializer.save()
        return Response(TaskSerializer(task).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PATCH'])
def update_task(request, task_id):
    """
    Updates a task's completion status.
    """
    try:
        task = Task.objects.get(id=task_id)
    except Task.DoesNotExist:
        return Response({"error": "Task not found"}, status=status.HTTP_404_NOT_FOUND)

    # Only allow updating the completed field
    if 'completed' in request.data:
        task.completed = request.data['completed']
        task.save()
        return Response(TaskSerializer(task).data)

    return Response({"error": "Invalid field"}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def list_tasks(request):
    """
    Returns all incomplete tasks from the database.
    """
    tasks = Task.objects.filter(completed=False).order_by('-id')  # Most recent first, exclude completed
    serializer = TaskSerializer(tasks, many=True)
    return Response(serializer.data)
