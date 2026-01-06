#!/bin/bash
# ==============================================================================
# IOS SYNC - PREPARE WEB FILES FOR XCODE
# ==============================================================================
# Purpose: Build web bundle and sync to iOS, then manually run from Xcode
#
# What it does:
# 1. Builds production web bundle (optimized, minified)
# 2. Copies web files to iOS assets directory
# 3. You manually build and run from Xcode (faster iteration)
#
# Prerequisites:
# - Xcode installed and iOS project opened
#
# Usage: ./sync-ios.sh
#        Then press Run (▶️) button in Xcode
#
# Difference from rebuild-ios.sh:
# - rebuild-ios.sh: Fully automated (web build + iOS build + install + launch)
# - sync-ios.sh: Semi-automated (web build + sync, then manual Xcode run)
#
# When to use this script:
# - Faster workflow when working in Xcode
# - Want to use Xcode debugger and tools
# - Only changed web code (not native iOS code)
# - Prefer manual control over build process
#
# When to use rebuild-ios.sh instead:
# - Want fully automated build and install
# - Don't need Xcode IDE open
# - Testing final production build
# ==============================================================================

# Exit immediately if any command fails (error handling)
set -e

# ==============================================================================
# STEP 1: Build production web bundle
# ==============================================================================
echo "🔨 Building web production bundle..."
# yarn rw build web: Builds optimized production version
# - Minifies JavaScript and CSS
# - Optimizes images and assets
# - Creates static files in web/dist/
# - Removes source maps and debug code
yarn rw build web

# ==============================================================================
# STEP 2: Copy web files to iOS assets directory
# ==============================================================================
echo "📦 Copying files to iOS assets..."

# Delete old assets to ensure clean build
# ios/App/App/public/: Where Capacitor stores web files
# - This directory gets bundled into the iOS app
# - Must be cleaned to remove stale files
rm -rf ios/App/App/public/*

# Copy new production build to iOS assets
# web/dist/*: Production web bundle (HTML, JS, CSS, images)
# Copies all files recursively to iOS assets directory
cp -r web/dist/* ios/App/App/public/

# ==============================================================================
# STEP 3: Manual Xcode build and run
# ==============================================================================
echo "✅ Done! Web files are synced to iOS project."
echo ""
echo "Next steps:"
echo "1. Open Xcode (if not already open)"
echo "2. Press the Run button (▶️) in Xcode toolbar"
echo "3. Xcode will build and install the app on simulator"
echo ""
echo "💡 Tip: Keep this terminal open. Run this script whenever you"
echo "   change web code, then press Run in Xcode to see changes."
