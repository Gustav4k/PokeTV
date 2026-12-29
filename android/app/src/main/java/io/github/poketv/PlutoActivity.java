package io.github.poketv;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** Site oficial da Pluto TV, deitado e sem barras. WebView comum: a página não enxerga a ponte do Capacitor. */
public class PlutoActivity extends AppCompatActivity {
    private static final String LER = "(() => { const v = document.querySelector('video');"
        + " return location.pathname.includes('/episode/') && v && !v.paused ? [location.href, document.title.split(' | ')[0], Math.floor(v.currentTime), Math.floor(v.duration) || 0] : null })()";
    private WebView web;
    private final Handler relogio = new Handler(Looper.getMainLooper());
    private final Runnable anotar = new Runnable() {
        @Override
        public void run() {
            ler(false);
            relogio.postDelayed(this, 5000);
        }
    };

    private void ler(boolean saindo) {
        web.evaluateJavascript(LER, r -> {
            if (r == null || !r.startsWith("[")) return;
            getSharedPreferences("pluto", MODE_PRIVATE).edit().putString("ultimo", r).apply();
            MainActivity.entregar(saindo);
        });
        manterLogin();
    }

    // A Pluto guarda o login em cookie "de sessão", e o Capacitor apaga esses a cada abertura do app:
    // regrava com validade de um ano. Os cookies ptv_ são todos de pluto.tv, caminho "/".
    private static void manterLogin() {
        CookieManager cookies = CookieManager.getInstance();
        String todos = cookies.getCookie("https://pluto.tv/");
        if (todos == null) return;
        for (String c : todos.split("; ")) {
            if (c.startsWith("ptv_")) cookies.setCookie("https://pluto.tv/", c + "; Path=/; Max-Age=31536000; SameSite=Lax");
        }
        cookies.flush();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if ("https".equals(request.getUrl().getScheme()) && "pluto.tv".equals(request.getUrl().getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                } catch (ActivityNotFoundException e) {
                    // link para um app que não está instalado (ex.: loja): fica na página
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                // só o necessário para vídeo protegido; nada de câmera ou microfone
                for (String r : request.getResources()) {
                    if (PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID.equals(r)) {
                        request.grant(new String[] { r });
                        return;
                    }
                }
                request.deny();
            }
        });
        setContentView(web);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        barras.hide(WindowInsetsCompat.Type.systemBars());
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (web.canGoBack()) web.goBack();
                else finish();
            }
        });
        web.loadUrl(getIntent().getDataString());
    }

    @Override
    protected void onPause() {
        relogio.removeCallbacks(anotar);
        ler(true); // anota e já envia: o Android pode congelar o app logo depois
        web.onPause(); // senão o som continua com o app em segundo plano
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        relogio.postDelayed(anotar, 5000);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
