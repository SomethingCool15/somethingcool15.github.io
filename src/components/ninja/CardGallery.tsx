"use client";
// The three example cards, drawn by Your Ninja Chapter's own card scripts with the data the game would send.
import GameCard from "./GameCard";
import s from "./Ninja.module.css";

export default function CardGallery() {
  return (
    <div className={s.gallery}>
      <div className={s.galleryCol}>
        <GameCard kind="technique" title="Technique card: Katon: Gouka Mekkyaku, an S-rank fire technique, with its video" />
        <p className={s.cardCap}>
          <b>S-rank technique card</b>
          <span>Stats as chips, a clip of the technique, requirements and inline links. S-rank cards get a holographic sheen and drifting sparkles. Click the clip to play it.</span>
        </p>
      </div>
      <div className={s.galleryCol}>
        <GameCard kind="shinobi" title="Shinobi card: Yasiu of Kirigakure, grade S, with a holo effect" />
        <p className={s.cardCap}>
          <b>S-grade Shinobi card</b>
          <span>A character’s snapshot: grade, missions and a stat radar. Grade S unlocks the holo effect, and the card tilts toward your pointer.</span>
        </p>
        <GameCard kind="perk" title="Perk card: Mastery of Body, an Uchiha clan perk" />
        <p className={s.cardCap}>
          <b>Perk card</b>
          <span>Clan perks carry the clan’s mark as a watermark. Notes use the same inline tags as every card, so underlined words link to the in-game databook.</span>
        </p>
      </div>
    </div>
  );
}
