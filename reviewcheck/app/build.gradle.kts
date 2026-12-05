import java.util.Properties

plugins {
    id("com.android.application")
    // No org.jetbrains.kotlin.android: AGP 9 compiles Kotlin natively (built-in Kotlin).
}

// Release signing inputs, first hit wins: environment, ~/.gradle/gradle.properties (-P / gradle property),
// git-ignored reviewcheck/keystore.properties. Keys: RC_KEYSTORE, RC_KEYSTORE_PASSWORD, RC_KEY_ALIAS, RC_KEY_PASSWORD.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.isFile) f.inputStream().use { load(it) }
}

fun signingValue(name: String): String? =
    System.getenv(name)?.takeIf { it.isNotBlank() }
        ?: providers.gradleProperty(name).orNull?.takeIf { it.isNotBlank() }
        ?: keystoreProps.getProperty(name)?.takeIf { it.isNotBlank() }

val rcKeystore = signingValue("RC_KEYSTORE")
val rcKeystorePassword = signingValue("RC_KEYSTORE_PASSWORD")
val rcKeyAlias = signingValue("RC_KEY_ALIAS")
val rcKeyPassword = signingValue("RC_KEY_PASSWORD")
val haveReleaseKey = rcKeystore != null && rcKeystorePassword != null && rcKeyAlias != null &&
    rcKeyPassword != null && file(rcKeystore).isFile

android {
    namespace = "com.pechpech.reviewcheck"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.pechpech.reviewcheck"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        if (haveReleaseKey) {
            create("release") {
                storeFile = file(rcKeystore!!)
                storePassword = rcKeystorePassword
                keyAlias = rcKeyAlias
                keyPassword = rcKeyPassword
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Falls back to the debug key so the build never fails without a release keystore.
            signingConfig = if (haveReleaseKey) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.18.0")  // 1.19.x needs compileSdk 37
    implementation("androidx.appcompat:appcompat:1.8.0")
    implementation("androidx.activity:activity-ktx:1.13.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.11.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.11.1")
    implementation("androidx.recyclerview:recyclerview:1.4.0")
    implementation("com.google.android.material:material:1.14.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20260814")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.11.0")
}
