# AI Recruiter System Makefile

.PHONY: install start dev build clean help

# Default target
help:
	@echo "Available commands:"
	@echo "  make install  - Install project dependencies"
	@echo "  make start    - Start the development server"
	@echo "  make dev      - Alias for start (npm run dev)"
	@echo "  make build    - Build the project for production"
	@echo "  make clean    - Clean build artifacts"
	@echo "  make help     - Show this help message"

# Install dependencies
install:
	@echo "Installing dependencies..."
	npm install
	@echo "Dependencies installed successfully!"

# Start development server
start:
	@echo "Starting development server..."
	npm run dev

# Alias for start
dev: start

# Build for production
build:
	@echo "Building project for production..."
	npm run build
	@echo "Build completed successfully!"

# Clean build artifacts
clean:
	@echo "Cleaning build artifacts..."
	rm -rf dist/
	rm -rf node_modules/
	@echo "Clean completed!"

# Install and start in one command
setup: install start
