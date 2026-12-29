package io.github.poketv;

import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.Scanner;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static MainActivity aberta; // para a PlutoActivity entregar o que está tocando
    private View video;
    private WebChromeClient.CustomViewCallback videoDone;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CofrePlugin.class); // antes do super: é nele que a ponte é montada
        super.onCreate(savedInstanceState);
        aberta = this;
        WebView web = getBridge().getWebView();

        // links da Pluto TV abrem numa tela do app; os outros seguem para o navegador
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if ("poketv".equals(request.getUrl().getScheme())) { instalar(view); return true; }
                if (!"pluto.tv".equals(request.getUrl().getHost())) return super.shouldOverrideUrlLoading(view, request);
                startActivity(new Intent(MainActivity.this, PlutoActivity.class).setData(request.getUrl()));
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                entregarPluto(view, false);
            }
        });

        // áudio em português dentro do player do YouTube (mesmo script do app de Windows)
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            try (InputStream in = getAssets().open("public/audio-pt.js")) {
                String js = new Scanner(in, StandardCharsets.UTF_8.name()).useDelimiter("\\A").next();
                WebViewCompat.addDocumentStartJavaScript(web, js, Collections.singleton("https://www.youtube.com"));
                web.reload();
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
        }

        // o Capacitor cancela a tela cheia de vídeo; aqui ela funciona (deitada, sem as barras do sistema)
        BridgeWebChromeClient chrome = new BridgeWebChromeClient(getBridge()) {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (video != null) { callback.onCustomViewHidden(); return; }
                video = view;
                videoDone = callback;
                view.setBackgroundColor(Color.BLACK);
                ((ViewGroup) getWindow().getDecorView()).addView(view, new FrameLayout.LayoutParams(-1, -1));
                telaCheia(true);
            }

            @Override
            public void onHideCustomView() {
                if (video == null) return;
                ((ViewGroup) getWindow().getDecorView()).removeView(video);
                video = null;
                telaCheia(false);
                videoDone.onCustomViewHidden();
            }
        };
        web.setWebChromeClient(chrome);

        // botão voltar: sai da tela cheia, depois fecha o aviso, depois volta uma tela, depois fecha
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (video != null) chrome.onHideCustomView();
                else web.evaluateJavascript("typeof depois === 'function' && depois()", fechou -> {
                    if ("true".equals(fechou)) return;
                    if (web.canGoBack()) web.goBack();
                    else finish();
                });
            }
        });
    }

    private static final String REPO = "Gustav4k/PokeTV";
    private volatile boolean baixando;

    private static HttpURLConnection abrir(String endereco) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(endereco).openConnection();
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c;
    }

    // baixa o APK da versão que o latest.json anuncia, confere o SHA-256 publicado e abre o instalador do Android (que só aceita se a assinatura for a mesma)
    private void instalar(WebView web) {
        if (baixando) return;
        baixando = true;
        new Thread(() -> {
            try {
                File apk = new File(getCacheDir(), "PokeTV.apk");
                JSONObject info;
                try (InputStream in = abrir("https://raw.githubusercontent.com/" + REPO + "/main/latest.json").getInputStream()) {
                    info = new JSONObject(new Scanner(in, StandardCharsets.UTF_8.name()).useDelimiter("\\A").next());
                }
                String tag = info.getString("tag_name"), esperado = info.getJSONObject("sha256").getString("PokeTV.apk");
                if (!tag.matches("v\\d+(\\.\\d+)*")) throw new IOException("versão estranha no latest.json");
                HttpURLConnection c = abrir("https://github.com/" + REPO + "/releases/download/" + tag + "/PokeTV.apk");
                MessageDigest soma = MessageDigest.getInstance("SHA-256");
                long total = c.getContentLengthLong(), feito = 0;
                int antes = -1;
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                    byte[] bloco = new byte[65536];
                    for (int n; (n = in.read(bloco)) > 0; ) {
                        out.write(bloco, 0, n);
                        soma.update(bloco, 0, n);
                        feito += n;
                        int p = total > 0 ? (int) (feito * 100 / total) : 0;
                        if (p != antes) naPagina(web, "progresso(" + (antes = p) + ")");
                    }
                }
                StringBuilder obtido = new StringBuilder();
                for (byte b : soma.digest()) obtido.append(String.format("%02x", b & 0xff));
                if (!obtido.toString().equals(esperado)) throw new IOException("o arquivo baixado não confere com o publicado");
                Uri endereco = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apk);
                startActivity(new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(endereco, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            } catch (Exception e) {
                Log.e("PokeTV", "atualizar", e);
                naPagina(web, "falhou()");
            }
            baixando = false;
        }).start();
    }

    private void naPagina(WebView web, String js) {
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    @Override
    public void onResume() {
        super.onResume();
        entregarPluto(getBridge().getWebView(), false);
    }

    @Override
    public void onDestroy() {
        if (aberta == this) aberta = null;
        super.onDestroy();
    }

    static void entregar(boolean enviarJa) {
        if (aberta != null) aberta.entregarPluto(aberta.getBridge().getWebView(), enviarJa);
    }

    // passa à página o episódio da Pluto que a PlutoActivity anotou; só apaga depois que a página recebeu
    private void entregarPluto(WebView web, boolean enviarJa) {
        SharedPreferences guardado = getSharedPreferences("pluto", MODE_PRIVATE);
        String ultimo = guardado.getString("ultimo", null);
        if (ultimo == null) return;
        String js = "typeof doPluto === 'function' && (doPluto(..." + ultimo + ")" + (enviarJa ? ", sincronizar()" : "") + ", true)";
        web.evaluateJavascript(js, ok -> {
            if ("true".equals(ok)) guardado.edit().remove("ultimo").apply();
        });
    }

    private void telaCheia(boolean sim) {
        setRequestedOrientation(sim ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (sim) {
            barras.hide(WindowInsetsCompat.Type.systemBars());
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            barras.show(WindowInsetsCompat.Type.systemBars());
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }
}
