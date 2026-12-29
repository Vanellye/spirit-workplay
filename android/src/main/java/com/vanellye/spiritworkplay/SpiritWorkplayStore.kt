package com.vanellye.spiritworkplay

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException

/**
 * Reads the bundled Spirit Workplay data files and implements the
 * simulation-only surface shared with the JS entry (src/index.js).
 *
 * The bundled JSONs in src/main/assets/ are build-time copies of the
 * repository files (provider/provider-registry.json and the two
 * settings/<app>.spirit.settings.json files). Regenerate them from the
 * repository files whenever those change; this store never invents data.
 *
 * No network calls, no credentials, no live provider access.
 */
class SpiritWorkplayStore(private val context: Context) {

    private fun loadJSONObject(name: String): JSONObject {
        try {
            context.assets.open(name).use { input ->
                val text = input.bufferedReader(Charsets.UTF_8).readText()
                return JSONObject(text)
            }
        } catch (e: IOException) {
            throw IllegalStateException("missing bundled asset: $name", e)
        }
    }

    fun loadRegistry(): JSONObject = loadJSONObject("provider-registry.json")

    fun loadSettings(app: String): JSONObject {
        return when (app) {
            "standalone" -> loadJSONObject("standalone.spirit.settings.json")
            "ashshow" -> loadJSONObject("ashshow.spirit.settings.json")
            else -> throw IllegalArgumentException("unknown application: $app")
        }
    }

    fun listProviders(): JSONArray {
        val registry = loadRegistry()
        return registry.getJSONArray("providers")
    }

    /**
     * Deterministic simulated reply. [ritual] is the app's first ritual,
     * or null when the app has none. Same shaping as the JS entry.
     */
    fun simulatedReply(
        provider: String,
        model: String,
        input: String,
        voice: String,
        wisdomMode: String,
        ritual: String?
    ): String {
        val ritualLine = if (ritual != null) "Ritual: $ritual. " else ""
        return "[simulated · $provider/$model · voice $voice · $wisdomMode] ${ritualLine}Received: $input"
    }

    /**
     * Validates an envelope against the Runflow task-envelope schema
     * (runflow/task-envelope.schema.json). Returns the list of
     * violations; empty means valid.
     */
    fun validateEnvelope(envelope: JSONObject): List<String> {
        val errors = mutableListOf<String>()

        val id = envelope.opt("id")
        if (id !is Number || id.toDouble() % 1.0 != 0.0) {
            errors.add("id must be an integer")
        }

        val title = envelope.optString("title", "")
        if (title.isEmpty()) {
            errors.add("title must be a non-empty string")
        }

        val owner = envelope.optString("owner", "")
        if (owner !in setOf("PIEVE", "PAX", "PET", "WORK")) {
            errors.add("owner must be one of PIEVE, PAX, PET, WORK")
        }

        val risk = envelope.opt("risk")
        if (risk !is Number || risk.toDouble() % 1.0 != 0.0 ||
            risk.toInt() < 0 || risk.toInt() > 3
        ) {
            errors.add("risk must be an integer 0-3")
        }

        val scope = envelope.optString("scope", "")
        if (scope.isEmpty()) {
            errors.add("scope must be a non-empty string")
        }

        val status = envelope.optString("status", "")
        if (status !in setOf("DRAFT", "READY", "AUTHORIZED", "REVIEW", "COMPLETE")) {
            errors.add("status must be one of DRAFT, READY, AUTHORIZED, REVIEW, COMPLETE")
        }

        return errors
    }
}
