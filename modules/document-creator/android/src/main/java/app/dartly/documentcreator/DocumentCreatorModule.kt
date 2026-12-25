package app.dartly.documentcreator

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DocumentCreatorModule : Module() {
  private lateinit var launcher: AppContextActivityResultLauncher<String, Uri?>

  override fun definition() = ModuleDefinition {
    Name("DocumentCreator")

    RegisterActivityContracts {
      launcher = registerForActivityResult(CreateDocumentContract())
    }

    AsyncFunction("createDocumentAsync") Coroutine { name: String ->
      launcher.launch(name)?.toString()
    }
  }
}

private class CreateDocumentContract : AppContextActivityResultContract<String, Uri?> {
  override fun createIntent(context: Context, input: String): Intent =
    Intent(Intent.ACTION_CREATE_DOCUMENT)
      .addCategory(Intent.CATEGORY_OPENABLE)
      .setType("application/octet-stream")
      .putExtra(Intent.EXTRA_TITLE, input)

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): Uri? =
    intent?.data.takeIf { resultCode == Activity.RESULT_OK }
}
