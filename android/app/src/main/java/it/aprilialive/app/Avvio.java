package it.aprilialive.app;

import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Apre aprilialive.it a tutto schermo. Le impostazioni sono in AndroidManifest.xml. */
public class Avvio extends LauncherActivity {
    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        // Android 8.0 si blocca se una schermata trasparente decide l'orientamento
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.O) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT);
        }
    }

    /** Dice al sito il numero di questa app: se è vecchia, il sito propone il file nuovo (aggiornamento.js). */
    @Override
    protected Uri getLaunchingUrl() {
        return super.getLaunchingUrl().buildUpon()
                .appendQueryParameter("apk", String.valueOf(BuildConfig.VERSION_CODE)).build();
    }
}
