# ML Kit et WorkManager, qu'il embarque, créent ces classes par leur nom dès le lancement de l'app.
# Leurs propres règles gardent la classe sans son constructeur : c'était suffisant avant AGP 9
# (android.r8.strictFullModeForKeepRules). Sans ces lignes, l'app optimisée plante au démarrage.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
