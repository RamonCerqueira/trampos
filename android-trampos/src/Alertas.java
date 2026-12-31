package br.com.genioplay.trampos;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.*;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
import org.json.*;

public final class Alertas extends JobService {
    private static final int JOB=3102;
    private static final String CANAL="trampos_avisos";
    private static final ExecutorService fila=Executors.newSingleThreadExecutor();
    private static final Handler main=new Handler(Looper.getMainLooper());
    private static long ultimo=-10000;
    private static String cookie(){
        String all=CookieManager.getInstance().getCookie(MainActivity.BASE+"/");
        if(all!=null)for(String part:all.split(";")){
            String c=part.trim();
            if(c.startsWith("token=")&&c.length()>6)return c;
        }
        return "";
    }
    static void iniciar(Context ctx){
        NotificationManager nm=ctx.getSystemService(NotificationManager.class);
        NotificationChannel canal=new NotificationChannel(CANAL,"Avisos do Trampos",NotificationManager.IMPORTANCE_DEFAULT);
        canal.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        nm.createNotificationChannel(canal);
        JobScheduler jobs=ctx.getSystemService(JobScheduler.class);
        if(!nm.areNotificationsEnabled()){ jobs.cancel(JOB);return; }
        if(jobs.getPendingJob(JOB)==null)jobs.schedule(new JobInfo.Builder(JOB,new ComponentName(ctx,Alertas.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15*60000L).setPersisted(true).build());
        atualizar(ctx.getApplicationContext());
    }
    static class Sinal {
        final Context ctx;
        Sinal(Context c){ctx=c.getApplicationContext();}
        @JavascriptInterface public void atualizar(){main.post(()->Alertas.atualizar(ctx));}
    }
    private static void atualizar(Context ctx){
        long agora=SystemClock.elapsedRealtime();
        if(agora-ultimo<3000)return;
        ultimo=agora;
        sincronizar(ctx,()->{});
    }
    private static void sincronizar(Context ctx,Runnable fim){
        String token=cookie();
        NotificationManager nm=ctx.getSystemService(NotificationManager.class);
        if(token.isEmpty()||!nm.areNotificationsEnabled()){
            if(token.isEmpty())nm.cancelAll();
            fim.run();return;
        }
        fila.execute(()->{
            HttpURLConnection con=null;
            try{
                con=(HttpURLConnection)new URL(MainActivity.BASE+"/api/notificacoes?naoLidas=true").openConnection();
                con.setInstanceFollowRedirects(false);
                con.setRequestProperty("Cookie",token);
                con.setConnectTimeout(6000);con.setReadTimeout(8000);con.setUseCaches(false);
                if(con.getResponseCode()!=200)return;
                try(BufferedReader in=new BufferedReader(new InputStreamReader(con.getInputStream(),"UTF-8"))){
                    StringBuilder body=new StringBuilder();String line;
                    while((line=in.readLine())!=null){body.append(line);if(body.length()>524288)return;}
                    JSONArray itens=new JSONArray(body.toString());
                    main.post(()->{if(token.equals(cookie()))mostrar(ctx,itens);});
                }
            }catch(Exception e){android.util.Log.w("Trampos","Sincronização indisponível");}
            finally{if(con!=null)con.disconnect();main.post(fim);}
        });
    }
    private static void mostrar(Context ctx,JSONArray itens){
        NotificationManager nm=ctx.getSystemService(NotificationManager.class);
        if(itens.length()==0){nm.cancel(JOB);return;}
        try{
            JSONObject n=itens.getJSONObject(0);
            SharedPreferences pref=ctx.getSharedPreferences("avisos",MODE_PRIVATE);
            String id=n.getString("id");
            String chave="ultima_"+n.getString("usuarioId");
            String quando=n.getString("criadoEm");
            if(quando.compareTo(pref.getString(chave,""))<=0)return;
            Intent abrir=new Intent(ctx,MainActivity.class).setAction("br.com.genioplay.trampos.AVISOS")
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi=PendingIntent.getActivity(ctx,0,abrir,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            String msg=itens.length()==1?"Você tem uma atualização no Trampos.":itens.length()+" avisos aguardam sua leitura.";
            Notification aviso=new Notification.Builder(ctx,CANAL)
                .setSmallIcon(android.R.drawable.ic_dialog_info).setColor(0xff16c784)
                .setContentTitle(n.optString("titulo","Trampos")).setContentText(msg)
                .setContentIntent(pi).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).build();
            nm.notify(JOB,aviso);
            pref.edit().putString(chave,quando).apply();
        }catch(JSONException|SecurityException e){android.util.Log.w("Trampos","Aviso indisponível");}
    }
    @Override public boolean onStartJob(JobParameters p){
        main.post(()->sincronizar(this,()->jobFinished(p,false)));return true;
    }
    @Override public boolean onStopJob(JobParameters p){return false;}
}
