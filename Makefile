# Task Analyzer Development Makefile

.PHONY: help install install-dev setup run test test-pytest lint format clean

help: ## Show this help message
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-15s %s\n", $$1, $$2}'

install: ## Install core dependencies
	cd backend && pip install -r requirements.txt

install-dev: ## Install development dependencies
	cd backend && pip install -r requirements-dev.txt

setup: install ## Full setup (install core + migrate)
	cd backend && python manage.py migrate

setup-dev: install install-dev ## Full development setup
	cd backend && python manage.py migrate

run: ## Run development server
	cd backend && python manage.py runserver

test: ## Run Django tests
	cd backend && python manage.py test

test-pytest: ## Run tests with pytest
	cd backend && pytest

test-all: test test-pytest ## Run all tests

lint: ## Run code linting
	cd backend && flake8 .
	@echo "Linting complete"

format: ## Format code with black and isort
	cd backend && black .
	cd backend && isort .
	@echo "Code formatting complete"

check-format: ## Check code formatting without making changes
	cd backend && black --check .
	cd backend && isort --check-only .
	@echo "Code format check complete"

clean: ## Clean up cache files
	find . -type d -name "__pycache__" -exec rm -rf {} +
	find . -name "*.pyc" -delete
	find . -name "*.pyo" -delete
	@echo "Cache files cleaned"

shell: ## Open Django shell
	cd backend && python manage.py shell

migrate: ## Run database migrations
	cd backend && python manage.py migrate

makemigrations: ## Create new migrations
	cd backend && python manage.py makemigrations
