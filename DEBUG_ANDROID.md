# Android App Debugging Guide

## 1. Check if RedwoodJS dev server is running

```bash
# In one terminal (don't close this!):
yarn rw dev
```

Wait until you see:
```
api | Listening on http://0.0.0.0:8911/
web | webpack compiled successfully
```

## 2. Run the dev-android.sh script

```bash
# In ANOTHER terminal:
./dev-android.sh
```

- Select the emulator (e.g., Huawei P30 Pro)
- The app will launch on the emulator

## 3. Chrome DevTools debugging

### A. Open Chrome on your computer:
```
chrome://inspect
```

### B. Find your device:
- You should see: `Huawei P30 Pro (192.168.0.33:8910)`
- Below it: `com.boardu.app`
- Click the **"inspect"** link

### C. Check the Console:
- Click the Settings button in the app
- Check if there are any errors in the Console
- Screenshot or copy the error message

## 4. Check network connection

In the emulator:
- Open the browser (Chrome)
- Go to `http://192.168.0.33:8910`
- Does the Boardu app load?

If it DOES NOT load:
- Check your host machine's IP: `ifconfig | grep "inet " | grep -v 127.0.0.1`
- Update the IP address in `dev-android.sh`

## 5. Check Android logcat

```bash
# Real-time logs:
/Users/majzikbenceiMac/Library/Android/sdk/platform-tools/adb logcat | grep -i "capacitor\|boardu"

# Errors only:
/Users/majzikbenceiMac/Library/Android/sdk/platform-tools/adb logcat *:E
```

## 6. Common Issues

### Settings won't open:
- Check Chrome DevTools Console
- Is there a JavaScript error?
- Does the onClick event work?

### Dark/Light mode not detected:
- Android System Settings → Display → Dark theme
- Toggle it on/off
- The app should follow it (but only if you haven't set it manually!)

### API calls not working:
- Check: Is `yarn rw dev` running?
- Chrome DevTools → Network tab
- Are there GraphQL requests?
- What's the error message?
