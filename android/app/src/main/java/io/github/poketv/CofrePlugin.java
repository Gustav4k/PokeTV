package io.github.poketv;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Cifra a chave da sincronização com uma chave AES que não sai do Android Keystore. */
@CapacitorPlugin(name = "Cofre")
public class CofrePlugin extends Plugin {
    private static final String NOME = "poketv-cofre";

    private static SecretKey chave() throws Exception {
        KeyStore cofre = KeyStore.getInstance("AndroidKeyStore");
        cofre.load(null);
        if (cofre.containsAlias(NOME)) return (SecretKey) cofre.getKey(NOME, null);
        KeyGenerator gerador = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        gerador.init(new KeyGenParameterSpec.Builder(NOME, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .build());
        return gerador.generateKey();
    }

    // o resultado é "vetor inicial (12 bytes) + texto cifrado", em base64
    @PluginMethod
    public void cifrar(PluginCall pedido) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, chave());
            byte[] iv = c.getIV(), cifrado = c.doFinal(pedido.getString("texto", "").getBytes(StandardCharsets.UTF_8));
            byte[] tudo = new byte[iv.length + cifrado.length];
            System.arraycopy(iv, 0, tudo, 0, iv.length);
            System.arraycopy(cifrado, 0, tudo, iv.length, cifrado.length);
            pedido.resolve(new JSObject().put("valor", Base64.encodeToString(tudo, Base64.NO_WRAP)));
        } catch (Exception e) {
            pedido.reject("não consegui cifrar", e);
        }
    }

    @PluginMethod
    public void decifrar(PluginCall pedido) {
        try {
            byte[] tudo = Base64.decode(pedido.getString("texto", ""), Base64.NO_WRAP);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, chave(), new GCMParameterSpec(128, tudo, 0, 12));
            pedido.resolve(new JSObject().put("valor", new String(c.doFinal(tudo, 12, tudo.length - 12), StandardCharsets.UTF_8)));
        } catch (Exception e) {
            pedido.reject("não consegui decifrar", e);
        }
    }
}
