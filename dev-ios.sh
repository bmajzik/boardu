#!/bin/bash
# ==============================================================================
# IOS DEVELOPMENT WITH LIVE RELOAD
# ==============================================================================
# Purpose: Run iOS app in development mode with live reload
#
# What it does:
# 1. Runs Capacitor in live reload mode for iOS
# 2. Every code save automatically refreshes the app
#
# Prerequisites:
# - macOS with Xcode installed
# - iOS Simulator or physical device
# - RedwoodJS dev server must be running: yarn rw dev
#
# Usage: ./dev-ios.sh
#
# Note: iOS doesn't need explicit IP address like Android
#       localhost automatically works in iOS simulator
# ==============================================================================

# Exit immediately if any command fails (error handling)
set -e

# Display information to user
echo "🚀 RedwoodJS dev server must be running: yarn rw dev"
echo ""
echo "⏳ Running Capacitor in live reload mode..."
echo "   The app loads code from the live dev server"
echo "   Every save automatically refreshes the app!"
echo ""

# ==============================================================================
# Run Capacitor with live reload
# ==============================================================================
# npx cap run ios: Run Capacitor iOS project
#
# How it works:
# 1. Capacitor builds and installs the app on iOS simulator/device
# 2. App automatically connects to localhost:8910 (RedwoodJS dev server)
# 3. Every code change triggers automatic reload in the app
#
# Why no CAP_SERVER_URL needed:
# - iOS simulator shares network with host machine
# - localhost automatically resolves to host machine
# - Unlike Android where explicit IP is required
npx cap run ios

echo "✅ Done!"
