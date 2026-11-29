# Android INAV demo

The bundled `android/app/src/main/jniLibs/arm64-v8a/libinav_demo.so` is an
INAV 10.0.0 SITL executable with the MATEKH743HD demo profile, built from
shdenhome/inav commit `901d45462eba46891faf9f067d6608a8f68b333d` with the changes in
[`firmware.patch`](firmware.patch). Firmware license: [GPL-3.0](LICENSE).
It uses Android Bionic and `/system/bin/linker64`, PIE and 16 KiB page alignment.
It is an executable packaged as a native library so Android can extract it to
an executable application directory; it is not loaded with `System.loadLibrary`.

The native plugin starts it with its separate private `inav-demo-matekh743hd-v1.bin` EEPROM file, waits for its local
MSP listener at `127.0.0.1:5760`, and forwards data and diagnostic output to the
WebView. No simulator download or external server is required. This executable
supports ARM64 Android devices only; physical USB connections are independent.

Profile details and simulation limits: [MATEKH743HD (Russian)](MATEKH743HD.md).
The physical STM32 target is not compiled for the phone.

## Rebuild the executable

Use a Linux x86-64 host, Android NDK r28c, Python 3, Ruby 3, CMake 3.31,
make and the build dependencies required by the upstream INAV firmware.
From this repository's root:

```sh
git clone https://github.com/shdenhome/inav.git native-demo/firmware
git -C native-demo/firmware checkout 901d45462eba46891faf9f067d6608a8f68b333d
git -C native-demo/firmware apply ../firmware.patch
export ANDROID_NDK_HOME=/path/to/android-ndk-r28c
sh native-demo/build.sh
```

For an existing firmware checkout, set `INAV_DEMO_SOURCE` to the patched source
directory. `INAV_DEMO_BUILD` overrides the build output directory.
Both default directories are ignored by Git. Apply the patch only once.

The patch restricts TCP listeners to loopback, uses Bionic-compatible address
lookup flags, adapts the pthread priority API and `ffs()` header, and aligns the
SITL registry linker section. The address lookup change fixes the Android
`getaddrinfo: Invalid value for ai_flags` / connection-refused startup failure.

## Build the app

Use Node 24, JDK 21 and Android SDK 36, then run `npm ci`, `npm run sync`,
and `cd android && ./gradlew assembleDebug`. The checked-in executable can be
used without rebuilding the firmware. See the root README for Android setup.

The MATEKH743HD profile is verified on Linux using a host build of the same
patched source and the browser/native test bridge. This covers MSP capabilities,
three IMUs, two barometers, two external compasses, Battery 2, board timer mapping,
ESC protocol changes, rejection on DMA-less groups, EEPROM save/restart/readback,
mobile pages, per-sensor graphs, logging and reconnect. The Android executable
is compiled separately with NDK r28c and checked for ARM64/Bionic/16 KiB alignment.
It has not been run on an attached Android phone or emulator.

To run the protocol regression without Android, build the patched source with
`cmake -S native-demo/firmware -B native-demo/build/host -DSITL=ON
-DWARNINGS_AS_ERRORS=OFF -DCMAKE_BUILD_TYPE=Release`, then build target `SITL` and run:

```sh
python3 native-demo/test-profile.py --simulator native-demo/build/host/bin/SITL.elf
```

The test uses a temporary EEPROM file and requires local port 5760 to be free.
The previous public Beta 2 APK still contains the stock simulator; installing
this profile requires a new APK build.
