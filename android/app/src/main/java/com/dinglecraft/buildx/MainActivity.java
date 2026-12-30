package com.dinglecraft.buildx;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.util.Patterns;
import android.view.Gravity;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String CLOUD_SERVER_URL =
            "https://ais-pre-skcdbaddyysm3vcg2mss2j-394409477966.us-west2.run.app";
    private static final String OFFLINE_ASSET_URL = "file:///android_asset/index.html";
    private static final String PREFS_NAME = "dingle_apk_prefs";
    private static final String KEY_EMAIL = "cloud_login_email";

    private WebView webView;
    private SharedPreferences prefs;
    private boolean openMultiplayerOnLoad = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0b1220"));

        webView = new WebView(this);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (openMultiplayerOnLoad && url != null && url.startsWith(CLOUD_SERVER_URL)) {
                    openMultiplayerOnLoad = false;
                    triggerInGameCloudMultiplayer();
                }
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        // Dedicated floating Cloud Servers button (Email Login Gate -> Live Cloud Multiplayer)
        Button cloudBtn = new Button(this);
        cloudBtn.setText("☁ Cloud Servers");
        cloudBtn.setAllCaps(false);
        cloudBtn.setTextColor(Color.WHITE);
        cloudBtn.setTextSize(12f);
        cloudBtn.setPadding(28, 14, 28, 14);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#1e40af"));
        bg.setCornerRadius(28f);
        bg.setStroke(2, Color.parseColor("#60a5fa"));
        cloudBtn.setBackground(bg);
        cloudBtn.setOnClickListener(v -> showCloudServerEmailGate());

        FrameLayout.LayoutParams btnParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.END
        );
        btnParams.setMargins(0, 20, 20, 0);
        root.addView(cloudBtn, btnParams);

        setContentView(root);
        webView.loadUrl(OFFLINE_ASSET_URL);
    }

    private void showCloudServerEmailGate() {
        String savedEmail = prefs.getString(KEY_EMAIL, "");
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(48, 28, 48, 12);

        TextView note = new TextView(this);
        note.setText("Log in with your email to access the live Dingle Craft cloud multiplayer servers.");
        note.setTextSize(13f);
        layout.addView(note);

        final EditText emailInput = new EditText(this);
        emailInput.setHint("you@example.com");
        emailInput.setInputType(InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        emailInput.setText(savedEmail);
        layout.addView(emailInput);

        AlertDialog.Builder builder = new AlertDialog.Builder(this)
                .setTitle("Cloud Multiplayer Login")
                .setView(layout)
                .setNegativeButton("Cancel", null)
                .setNeutralButton("Offline Mode", (d, w) -> {
                    openMultiplayerOnLoad = false;
                    webView.loadUrl(OFFLINE_ASSET_URL);
                })
                .setPositiveButton("Connect to Cloud", null);

        AlertDialog dialog = builder.create();
        dialog.setOnShowListener(d -> {
            Button ok = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
            ok.setOnClickListener(v -> {
                String email = emailInput.getText().toString().trim();
                if (email.isEmpty() || !Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
                    emailInput.setError("Enter a valid email address");
                    return;
                }
                prefs.edit().putString(KEY_EMAIL, email).apply();
                dialog.dismiss();
                connectToCloudServers();
            });
        });
        dialog.show();
    }

    private void connectToCloudServers() {
        String email = prefs.getString(KEY_EMAIL, "");
        Toast.makeText(this, "Connecting " + email + " to Cloud Servers…", Toast.LENGTH_SHORT).show();
        String current = webView.getUrl();
        if (current != null && current.startsWith(CLOUD_SERVER_URL)) {
            triggerInGameCloudMultiplayer();
        } else {
            openMultiplayerOnLoad = true;
            webView.loadUrl(CLOUD_SERVER_URL);
        }
    }

    private void triggerInGameCloudMultiplayer() {
        String email = prefs.getString(KEY_EMAIL, "").replace("'", "");
        String safeUser = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String js = "(function(){"
                + "var mpUrl=document.getElementById('mpUrl');"
                + "if(mpUrl)mpUrl.value='" + CLOUD_SERVER_URL + "';"
                + "var mpName=document.getElementById('mpName');"
                + "if(mpName&&!mpName.value)mpName.value='" + safeUser + "';"
                + "var btn=document.getElementById('mpMenuBtn');"
                + "if(btn)btn.click();"
                + "})();";
        webView.evaluateJavascript(js, null);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
