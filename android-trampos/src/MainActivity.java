package br.com.genioplay.trampos;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;

public final class MainActivity extends Activity {
    static final String BASE="https://trampos.genioplay.com.br";
    static final String HOME=BASE+"/painel";
    private WebView web;
    private LinearLayout error;
    private ValueCallback<Uri[]> files;
    private GeolocationPermissions.Callback geo;
    private String origin;
    private boolean failed;

    private static boolean internal(Uri uri) {
        return uri!=null && "https".equals(uri.getScheme())
            && "trampos.genioplay.com.br".equals(uri.getEncodedAuthority());
    }
    private static boolean landing(Uri uri) {
        return internal(uri) && (uri.getPath()==null || uri.getPath().matches("/*"));
    }
    private void external(Uri uri) {
        if(uri==null || !java.util.Arrays.asList("https","mailto","tel","geo","whatsapp").contains(uri.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch(ActivityNotFoundException ex){Toast.makeText(this,"Nenhum aplicativo compatível.",Toast.LENGTH_SHORT).show();}
    }
    private void retry() {
        failed=false;
        error.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        web.loadUrl(destino(getIntent()));
    }
    private String destino(Intent intent){
        return "br.com.genioplay.trampos.AVISOS".equals(intent.getAction())?BASE+"/notificacoes":HOME;
    }
    @Override protected void onNewIntent(Intent i){
        super.onNewIntent(i);setIntent(i);retry();
    }
    private void showError(){
        failed=true;
        web.setVisibility(View.INVISIBLE);
        error.setVisibility(View.VISIBLE);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(9,19,33));
        if(Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view,wi)->{
                Insets i=wi.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                view.setPadding(i.left,i.top,i.right,i.bottom);
                return wi;
            });
        }
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(9,19,33));
        root.addView(web);
        error=new LinearLayout(this);
        error.setOrientation(LinearLayout.VERTICAL);
        error.setGravity(Gravity.CENTER);
        error.setPadding(48,24,48,24);
        TextView text=new TextView(this);
        text.setGravity(Gravity.CENTER);
        text.setTextSize(18);
        text.setTextColor(Color.WHITE);
        text.setText("Não foi possível abrir o Trampos.\nConfira sua conexão e tente novamente.\n");
        Button button=new Button(this);
        button.setText("Tentar novamente");
        button.setOnClickListener(v->retry());
        error.addView(text);
        error.addView(button);
        root.addView(error);
        setContentView(root);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString()+" TramposAndroid/1.1");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.addJavascriptInterface(new Alertas.Sinal(this),"TramposAvisos");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req) {
                if(!req.isForMainFrame()) return false;
                Uri u=req.getUrl();
                if(landing(u)){v.loadUrl(HOME);return true;}
                if(internal(u))return false;
                external(u);
                return true;
            }
            @Override public void doUpdateVisitedHistory(WebView v,String url,boolean reload) {
                if(landing(Uri.parse(url)))v.evaluateJavascript("location.replace('/painel')",null);
            }
            @Override public void onPageFinished(WebView v,String url){
                if(failed||!internal(Uri.parse(url)))return;
                CookieManager.getInstance().flush();
                v.evaluateJavascript("(()=>{if(window.tramposShell)return;window.tramposShell=true;"+
                  "const css=document.createElement('style');css.textContent='a[href=\"/\"]:not(:has(img)){display:none!important}';document.head.appendChild(css);"+
                  "document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.origin===location.origin&&a.pathname==='/'){e.preventDefault();e.stopImmediatePropagation();location.replace('/painel')}},true)})()",null);
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e) {
                if(r.isForMainFrame())showError();
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response) {
                if(r.isForMainFrame()&&response.getStatusCode()>=500)showError();
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback cb) {
                if(!internal(Uri.parse(o))||geo!=null){cb.invoke(o,false,false);return;}
                origin=o;
                geo=cb;
                if(hasLocation())finishGeo();
                else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION},12);
            }
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(files!=null||v.getUrl()==null||!internal(Uri.parse(v.getUrl())))return false;
                files=cb;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*","application/pdf","video/mp4","text/csv","application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
                try {startActivityForResult(pick,22);}
                catch(ActivityNotFoundException e){files=null;cb.onReceiveValue(null);}
                return true;
            }
        });
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
        if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
           && !getPreferences(MODE_PRIVATE).getBoolean("solicitou",false)){
            getPreferences(MODE_PRIVATE).edit().putBoolean("solicitou",true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},13);
        }
        retry();
    }
    private boolean hasLocation(){
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED||checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED;
    }
    private void finishGeo(){
        if(geo!=null)geo.invoke(origin,hasLocation(),false);
        geo=null;
    }
    @Override public void onRequestPermissionsResult(int id,String[] p,int[] results){
        super.onRequestPermissionsResult(id,p,results);
        if(id==12)finishGeo();
        if(id==13)Alertas.iniciar(this);
    }
    @Override protected void onActivityResult(int id,int result,Intent data){
        super.onActivityResult(id,result,data);
        if(id==22&&files!=null){
            Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
            files.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
            files=null;
        }
    }
    private void back(){
        if(!failed&&web.canGoBack())web.goBack();else finish();
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onPause(){web.onPause();CookieManager.getInstance().flush();super.onPause();}
    @Override protected void onResume(){super.onResume();web.onResume();Alertas.iniciar(this);}
    @Override protected void onDestroy(){
        if(files!=null)files.onReceiveValue(null);
        if(geo!=null)geo.invoke(origin,false,false);
        web.destroy();
        super.onDestroy();
    }
}
