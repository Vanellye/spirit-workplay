/*
 * Spirit Workplay — Android library module (Capacitor 8).
 * Defaults follow the Capacitor 8 plugin template: compileSdk 36,
 * minSdk 24, AGP 8.13, Kotlin 2.2.20. The org.json API used by the
 * store ships with the Android framework; it is not a declared
 * dependency.
 */
plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.vanellye.spiritworkplay"
    compileSdk = 36

    defaultConfig {
        minSdk = 24
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("com.getcapacitor:capacitor:8.0.0")
}
