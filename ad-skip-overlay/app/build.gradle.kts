import java.util.Properties

plugins {
    id("com.android.application")
    // No org.jetbrains.kotlin.android: AGP 9 compiles Kotlin natively (built-in Kotlin).
}

// Release signing inputs, first hit wins: environment, gradle property (-P / ~/.gradle/gradle.properties),
// git-ignored adskip-keystore.properties in the project root.
// Keys: ADSKIP_KEYSTORE, ADSKIP_KEYSTORE_PASSWORD, ADSKIP_KEY_ALIAS, ADSKIP_KEY_PASSWORD.
val keystoreProps = Properties().apply {
    val f = rootProject.file("adskip-keystore.properties")
    if (f.isFile) f.inputStream().use { load(it) }
}

fun signingValue(name: String): String? =
    System.getenv(name)?.takeIf { it.isNotBlank() }
        ?: providers.gradleProperty(name).orNull?.takeIf { it.isNotBlank() }
        ?: keystoreProps.getProperty(name)?.takeIf { it.isNotBlank() }

val asKeystore = signingValue("ADSKIP_KEYSTORE")
val asKeystorePassword = signingValue("ADSKIP_KEYSTORE_PASSWORD")
val asKeyAlias = signingValue("ADSKIP_KEY_ALIAS")
val asKeyPassword = signingValue("ADSKIP_KEY_PASSWORD")
val haveReleaseKey = asKeystore != null && asKeystorePassword != null && asKeyAlias != null &&
    asKeyPassword != null && file(asKeystore).isFile

android {
    namespace = "com.pechpech.adskip"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.pechpech.adskip"
        minSdk = 30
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
                storeFile = file(asKeystore!!)
                storePassword = asKeystorePassword
                keyAlias = asKeyAlias
                keyPassword = asKeyPassword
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

    testImplementation("junit:junit:4.13.2")
}
