<template>
  <div class="flex items-center justify-center gap-x-3">
    <IconPark :icon="loopType===0?PlayOnce:loopType===1?LoopOnce:ShuffleOne" size="20" :stroke-width="3"
              class="hover-text" @click="toggleLoop"/>
    <IconPark :icon="GoStart" size="28" theme="filled" class="hover-text" @click="prev"/>
    <div class="play-btn-wrapper">
      <IconPark v-if="isLoading || isBuffering" :icon="Load" size="45" theme="filled" class="loading-icon text-emerald-400"/>
      <IconPark v-else :icon="isPause?Play:PauseOne" size="45" theme="filled" class="hover-text text-emerald-400"
                @click="togglePlay"/>
    </div>
    <IconPark :icon="GoEnd" size="28" class="hover-text" @click="next"/>
    <el-popover placement="top" width="50px">
      <template #reference>
        <IconPark :icon="VolumeSmall" size="20" :stroke-width="3" class="hover-text"/>
      </template>
      <PlayerVolumeSlider/>
    </el-popover>

  </div>
</template>

<script setup lang="ts">
import {Play, PauseOne, LoopOnce, ShuffleOne, PlayOnce, GoEnd, GoStart, VolumeSmall, Load} from "@icon-park/vue-next";
import {toRefs} from "vue";
import IconPark from "@/components/common/IconPark.vue";
import PlayerVolumeSlider from "@/components/layout/footer/PlayerVolumeSlider.vue";
import {usePlayerStore} from "@/stores/player";


const {toggleLoop, loopType, next, prev, togglePlay, isPause, isLoading, isBuffering} = toRefs(usePlayerStore())

</script>


<style lang="scss">
.controller-icon {
  @apply hover:text-emerald-400 cursor-pointer transition-colors;
}

.play-btn-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
