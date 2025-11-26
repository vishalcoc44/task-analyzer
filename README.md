# Smart Task Analyzer

A Django-based task management system that intelligently prioritizes tasks using a multi-factor scoring algorithm. The application evaluates tasks based on urgency, importance, effort requirements, and dependency relationships to help users focus on high-impact work.

## Setup Instructions

### Prerequisites
- Python 3.8+
- Django 4.0+
- Modern web browser

### Backend Setup
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

# Install core dependencies
pip install -r requirements.txt

# Optional: Install development dependencies for testing and code quality
pip install -r requirements-dev.txt

# Setup database
python manage.py migrate

# Run development server
python manage.py runserver
```

### Development Setup (Optional)
```bash
# Install development dependencies
pip install -r requirements-dev.txt

# Or use the Makefile for easier development workflow
make setup-dev  # Install all dependencies and setup database
make run        # Run development server
make test-all   # Run all tests
make format     # Format code
make lint       # Check code quality
```

#### Manual Commands
```bash
# Run tests with pytest
pytest

# Run Django's built-in tests
python manage.py test

# Code formatting
black .
isort .

# Linting
flake8 .
```

### Frontend Setup
1. Ensure the Django backend is running on `http://127.0.0.1:8000`
2. Open `frontend/index.html` in your web browser
3. The application will automatically connect to the backend API

## Algorithm Explanation

The task prioritization algorithm implements a sophisticated scoring system that balances multiple competing factors to determine task priority. The algorithm calculates a weighted score using four key dimensions: urgency, importance, effort, and dependencies. Each factor contributes to a final score that ranges from 0-100, with higher scores indicating higher priority tasks.

### Urgency Factor (20% weight)
The urgency component evaluates temporal pressure based on the task's due date relative to the current date. The implementation uses a logarithmic decay function to model how urgency naturally diminishes as deadlines extend further into the future:

- **Overdue Tasks**: Receive a 1.5x multiplier to create immediate pressure for completion
- **Due Today**: Get a 2x multiplier for maximum urgency
- **Future Tasks**: Use logarithmic decay (`1/log(days+2)`) to prevent distant deadlines from losing all urgency while ensuring recent deadlines carry more weight

This approach prevents the common pitfall where tasks due in 6 months have zero urgency, while mathematically ensuring that tasks due tomorrow are significantly more urgent than those due in two days.

### Importance Factor (15% weight)
User-provided importance ratings (1-10 scale) are linearly mapped to the scoring system. A task rated 10/10 receives the full 15-point contribution, while a 1/10 task receives minimal importance weighting. This direct mapping preserves user intent while allowing the algorithm to balance importance against other factors.

### Effort Factor (10% weight)
The effort component implements an inverse relationship where lower-effort tasks receive higher scores, promoting "quick wins" that can build momentum. The formula `weight × (1/(effort+1))` ensures:
- Zero-effort tasks receive maximum effort score
- Effort scores diminish gradually rather than abruptly
- The +1 prevents division by zero

### Dependency Factor (25% weight)
Dependencies represent the most heavily weighted factor, recognizing that blocking tasks create cascading delays. The algorithm counts how many other tasks depend on each task, with higher dependency counts resulting in proportional score increases. This creates a natural prioritization where foundational tasks that unblock multiple downstream activities receive appropriate emphasis.

### Circular Dependency Detection
The system implements a depth-first search (DFS) algorithm to detect circular dependencies in the task graph. When cycles are detected, affected tasks are flagged in the response, preventing infinite loops and alerting users to dependency conflicts that require manual resolution.

### Strategy Configurations
The algorithm supports four predefined strategies that adjust factor weightings for different contexts:

- **Smart Balance** (Default): Balanced weighting across all factors
- **Deadline Driven**: 90% urgency weight for time-critical scenarios
- **High Impact**: 80% importance weight for strategic prioritization
- **Fastest Wins**: 80% effort weight for momentum-building

### Algorithm Robustness
The implementation includes comprehensive error handling for edge cases:
- Missing or invalid due dates default to base urgency
- Zero or negative effort values are handled gracefully
- Empty dependency lists are processed without errors
- The system maintains consistent scoring across repeated evaluations

This multi-factor approach creates an intelligent prioritization system that adapts to different work contexts while maintaining mathematical rigor and user transparency. The weighted scoring ensures no single factor dominates inappropriately, while the configurable strategies allow users to adjust the algorithm for their specific workflow needs.

## Design Decisions

### Architecture Choices
**Decoupled Backend/Frontend**: Django REST Framework backend with vanilla JavaScript frontend enables independent scaling and development cycles. This architecture supports future enhancements like mobile applications or third-party integrations.

**Stateless Analysis Endpoint**: The `/api/tasks/analyze/` endpoint processes task arrays without database persistence, enabling rapid "what-if" analysis and supporting bulk evaluation scenarios.

**Database Persistence**: SQLite with Django ORM provides reliable data persistence for long-term task tracking while maintaining simplicity for development and deployment.

### Trade-offs Made

**Framework Selection**: Django was chosen over lighter frameworks for its robust ORM, security features, and rapid development capabilities, accepting slightly higher complexity for significant productivity gains.

**Frontend Simplicity**: Vanilla JavaScript over modern frameworks reduces build complexity and dependency management while maintaining responsive user experience and API integration.

**Single-Page Design**: All functionality consolidated into one interface prioritizes user experience over complex navigation, accepting potential scalability limitations for focused task management.

## Time Breakdown

- Backend Setup & Models: 30 minutes
- Scoring Algorithm Implementation: 45 minutes
- API Development: 30 minutes
- Frontend Development: 45 minutes
- Testing & Documentation: 30 minutes

## Bonus Challenges Attempted

- **Dependency Graph Analysis**: Implemented circular dependency detection using DFS algorithm with task scoring boosts for blocking tasks
- **Date Intelligence**: Enhanced urgency calculations with overdue (1.5x) and due-today (2x) multipliers
- **Unit Tests**: Comprehensive test suite covering scoring logic, edge cases, and dependency detection

## Future Improvements

With additional development time, the following enhancements would significantly improve the system:

### Algorithm Enhancements
- **Machine Learning Integration**: Implement user feedback loops to learn and adapt scoring weights based on completed task success rates
- **Context Awareness**: Add time-of-day and user energy level considerations for more intelligent scheduling
- **Workload Balancing**: Implement capacity planning to prevent task overload during peak periods

### User Experience Improvements
- **Task Templates**: Predefined task types with default scoring weights for common work categories
- **Bulk Operations**: Multi-select task management with batch priority adjustments
- **Progress Tracking**: Visual progress indicators and completion rate analytics

### Technical Enhancements
- **Real-time Collaboration**: WebSocket integration for team task coordination and live updates
- **Advanced Filtering**: Custom views for different user roles and project contexts
- **API Expansion**: RESTful API with authentication for third-party tool integration
- **Performance Optimization**: Caching layer for frequently accessed task analysis results

### Scalability Considerations
- **Database Migration**: PostgreSQL implementation for production deployment with advanced querying capabilities
- **Microservices Architecture**: Separate scoring service for high-throughput task analysis
- **Container Orchestration**: Docker/Kubernetes deployment for scalable cloud hosting
