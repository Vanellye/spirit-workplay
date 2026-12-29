package com.vanellye.spiritworkplay

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray

/**
 * Capacitor bridge for Spirit Workplay (Android).
 * The name "SpiritWorkplay" must match the registerPlugin name in
 * src/capacitor.ts and the jsName on iOS.
 */
@CapacitorPlugin(name = "SpiritWorkplay")
class SpiritWorkplayPlugin : Plugin() {

    private val store: SpiritWorkplayStore by lazy { SpiritWorkplayStore(context) }

    @PluginMethod
    fun listProviders(call: PluginCall) {
        try {
            val providers = store.listProviders()
            val result = JSObject()
            result.put("providers", providers)
            call.resolve(result)
        } catch (e: Exception) {
            call.reject("failed to load provider registry: ${e.message}")
        }
    }

    @PluginMethod
    fun getSettings(call: PluginCall) {
        val app = call.getString("app")
        if (app == null) {
            call.reject("app is required: 'standalone' or 'ashshow'")
            return
        }
        try {
            val settings = store.loadSettings(app)
            val result = JSObject()
            result.put("settings", settings)
            call.resolve(result)
        } catch (e: IllegalArgumentException) {
            call.reject("unknown application: $app")
        } catch (e: Exception) {
            call.reject("failed to load settings: ${e.message}")
        }
    }

    @PluginMethod
    fun simulatedReply(call: PluginCall) {
        val provider = call.getString("provider")
        val model = call.getString("model")
        val input = call.getString("input")
        if (provider == null || model == null || input == null) {
            call.reject("provider, model and input are required")
            return
        }
        var voice = "Guide"
        var wisdomMode = "Inquiry Led"
        var ritual: String? = null
        val app = call.getString("app")
        if (app != null) {
            try {
                val settings = store.loadSettings(app)
                val personality = settings.getJSONObject("personality")
                voice = personality.optString("voice", "Guide")
                wisdomMode = personality.optString("wisdom_mode", "Inquiry Led")
                val rituals = personality.optJSONArray("rituals")
                if (rituals != null && rituals.length() > 0) {
                    ritual = rituals.optString(0)
                }
            } catch (e: IllegalArgumentException) {
                call.reject("unknown application: $app")
                return
            } catch (e: Exception) {
                call.reject("failed to load settings: ${e.message}")
                return
            }
        }
        val reply = store.simulatedReply(provider, model, input, voice, wisdomMode, ritual)
        val result = JSObject()
        result.put("reply", reply)
        call.resolve(result)
    }

    @PluginMethod
    fun validateEnvelope(call: PluginCall) {
        val envelope = call.getObject("envelope")
        if (envelope == null) {
            call.reject("envelope is required")
            return
        }
        val errors = store.validateEnvelope(envelope)
        val result = JSObject()
        result.put("valid", errors.isEmpty())
        result.put("errors", JSONArray(errors))
        call.resolve(result)
    }

    @PluginMethod
    fun runtimeInfo(call: PluginCall) {
        try {
            val registry = store.loadRegistry()
            val result = JSObject()
            result.put("interface", registry.getString("interface"))
            result.put("law", registry.getString("law"))
            result.put("version", "0.3.0")
            result.put("simulation", "simulation-first")
            call.resolve(result)
        } catch (e: Exception) {
            call.reject("failed to load provider registry: ${e.message}")
        }
    }
}
