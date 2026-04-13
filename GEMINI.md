# Mou-Finance Sanctuary Foundation

This document tracks the foundational mandates and current state of the Mou-Finance PFMA.

## Core Mandates
- **Visual Language:** "Guided Sanctuary" — Premium, minimalist, and local-first. Use soft gradients, high-quality shadows (`shadow-[0_30px_70px_rgba(0,64,161,0.3)]`), and rounded-3xl/2rem corners.
- **Workflow Tone:** Peer-to-peer, collaborative, and conversational.
- **Data Strategy:** Local-first with Cloud Sync. SQLite is the primary vault; Firebase Firestore acts as a background backup.

## Current State (Production Ready Backend)
- **Database:** SQLite (via Capacitor SQLite) fully operational on Web/Localhost.
- **WASM Stability:** Implemented sequential fetching and ultra-defensive transaction handling to prevent WASM bridge crashes and "nested transaction" errors. 
- **Sync:** Firebase Auth (Email/Password registration) and Firestore background sync are active.
- **Cloud Restoration:** Implemented "Returning User" flow that allows users to restore their entire local SQLite vault from cloud backup via email login.
- **Data Lifecycle:** Data persistence is handled via standard CRUD operations with immediate SQLite commits and background Firebase sync. (Flush All functionality removed for rework).
- **UI & Forms:** All form inputs updated with `forwardRef`. Implemented robust `isSubmitting` refs to prevent duplicate entries.
- **Reports:** Precise "Balance Trajectory" calculation that isolates liquid bank assets from credit card liabilities for accurate historical trends.

## Final Milestone: Android Implementation
- **Status:** Web version is 100% verified, stable, and feature-complete for V1.
- **Next Step:** Android project synchronization, `google-services.json` integration, and APK generation.
